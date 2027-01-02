import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Keyboard,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { z } from 'zod';

import { CategoryField } from '@/components/category-field';
import { isMove, useDraftCategory, type AddTo, type ExpenseDraft } from '@/components/add-to-row';
import { AmountFormScreen } from '@/components/amount-form-screen';
import { REPEAT_ROW_HEIGHT } from '@/components/expense-form';
import { Icon } from '@/components/icon';
import { MerchantNoteFields } from '@/components/merchant-note-fields';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { LinkRow } from '@/components/ui/LinkRow';
import { Fonts, type Theme } from '@/constants/theme';
import type { AddedExpense } from '@/hooks/use-bank-messages';
import { useConfirmDiscard } from '@/hooks/use-confirm-discard';
import { useGroupCategories } from '@/hooks/use-group-categories';
import type { GroupExpense } from '@/hooks/use-group-expenses';
import type { Group, GroupMember } from '@/hooks/use-groups';
import { useKnownMerchants } from '@/hooks/use-known-merchants';
import { useRecentGroupExpenses } from '@/hooks/use-recent-expenses';
import type { RepeatLater } from '@/hooks/use-repeat-later';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, formatAmountInput, parseAmount } from '@/utils/amount';
import { warnIfGroupOverBudget } from '@/utils/budget-warning';
import { parseDateString, toDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { formatCurrency } from '@/utils/format';
import { MERCHANT_MAX_LENGTH } from '@/utils/merchant';
import {
  SPLIT_TYPES,
  fillParts,
  fromPaise,
  splitByPercent,
  splitEqually,
  toPaise,
  type SplitType,
} from '@/utils/split';
import { skipReminderToday } from '@/utils/reminder';
import { supabase } from '@/utils/supabase';

const AMOUNT_PATTERN = /^\d{1,10}([.,]\d{0,2})?$/;
const PERCENT_PATTERN = /^\d{1,3}([.,]\d{0,2})?$/;

const schema = z.object({
  amount: amountSchema,
  categoryId: z.string().min(1, 'Choose a category'),
  title: z.string().trim().max(100, 'Keep it under 100 characters'),
  merchant: z.string().trim().max(MERCHANT_MAX_LENGTH),
  paidBy: z.string().min(1, 'Choose who paid'),
  date: z.date(),
  splitType: z.enum(['equal', 'exact', 'percent']),
  // Keyed by member id.
  included: z.record(z.string(), z.boolean()),
  exact: z.record(z.string(), z.string()),
  percent: z.record(z.string(), z.string()),
});

type FormValues = z.infer<typeof schema>;

type Share = { member_id: string; amount: number; percent: number | null };

/** The splits where each person's part is typed. */
type PartType = Exclude<SplitType, 'equal'>;

/** Height of the line that says who paid and how it is split, with the space above it. */
const SPLIT_LINE_HEIGHT = 68;

/** How the line says each split, after "Split". */
const SPLIT_SUMMARY: Record<SplitType, string> = {
  equal: 'equally',
  exact: 'by amounts',
  percent: 'by percentages',
};

/** An amount or percentage being typed; unfinished entries count as 0. */
const readPart = (value = '') =>
  AMOUNT_PATTERN.test(value.trim()) ? parseAmount(value.trim()) : 0;

const savedParts = (expense: GroupExpense | undefined, type: PartType) =>
  expense?.split_type === type ? expense.shares.map(({ member_id }) => member_id) : [];

/** What each member pays, in paise, for the split being typed; unfinished entries count as 0. */
function previewShares(
  values: Pick<FormValues, 'amount' | 'splitType' | 'included' | 'exact' | 'percent'>,
  members: GroupMember[],
) {
  const total = AMOUNT_PATTERN.test(values.amount.trim())
    ? toPaise(parseAmount(values.amount.trim()))
    : 0;
  const byMember = new Map<string, number>();

  if (values.splitType === 'equal') {
    const ids = members.filter(({ id }) => values.included[id]).map(({ id }) => id);
    if (ids.length)
      splitEqually(total, ids.length).forEach((paise, i) => byMember.set(ids[i], paise));
    return { total, byMember, assigned: total, percentAssigned: 10000 };
  }

  if (values.splitType === 'exact') {
    let assigned = 0;
    for (const { id } of members) {
      const value = values.exact[id]?.trim() ?? '';
      const paise = AMOUNT_PATTERN.test(value) ? toPaise(parseAmount(value)) : 0;
      byMember.set(id, paise);
      assigned += paise;
    }
    return { total, byMember, assigned, percentAssigned: 10000 };
  }

  const percents = members.map(({ id }) => {
    const value = values.percent[id]?.trim() ?? '';
    return PERCENT_PATTERN.test(value) ? parseAmount(value) : 0;
  });
  const percentAssigned = percents.reduce((sum, percent) => sum + Math.round(percent * 100), 0);
  if (percentAssigned === 10000) {
    splitByPercent(total, percents).forEach((paise, i) => byMember.set(members[i].id, paise));
  }
  return { total, byMember, assigned: total, percentAssigned };
}

/** The shares to save, or a message saying what is wrong with the split. */
function buildShares(
  values: FormValues,
  members: GroupMember[],
): { shares: Share[] } | { error: string; isSum?: boolean } {
  const nameOf = (id: string) => members.find((member) => member.id === id)?.display_name ?? '';

  if (values.splitType === 'exact') {
    const bad = members.find(({ id }) => {
      const value = values.exact[id]?.trim() ?? '';
      return value !== '' && !AMOUNT_PATTERN.test(value);
    });
    if (bad) return { error: `Check the amount for ${bad.display_name}` };
  }
  if (values.splitType === 'percent') {
    const bad = members.find(({ id }) => {
      const value = values.percent[id]?.trim() ?? '';
      return value !== '' && !PERCENT_PATTERN.test(value);
    });
    if (bad) return { error: `Check the percentage for ${bad.display_name}` };
  }

  const { total, byMember, assigned, percentAssigned } = previewShares(values, members);
  if (values.splitType === 'equal' && byMember.size === 0) {
    return { error: 'Choose at least one person to split with' };
  }
  if (assigned !== total) {
    return {
      error: `The amounts add up to ${formatCurrency(fromPaise(assigned))}, not ${formatCurrency(fromPaise(total))}`,
      isSum: true,
    };
  }
  if (percentAssigned !== 10000) {
    return {
      error: `The percentages add up to ${percentAssigned / 100}%, not 100%`,
      isSum: true,
    };
  }

  const shares = [...byMember]
    // Equal splits keep everyone chosen; otherwise only people with something to pay.
    .filter(([id, paise]) => (values.splitType === 'equal' ? values.included[id] : paise > 0))
    .map(([member_id, paise]) => ({
      member_id,
      amount: fromPaise(paise),
      percent: values.splitType === 'percent' ? parseAmount(values.percent[member_id]) : null,
    }));
  if (shares.length === 0) return { error: `Choose who shares this with ${nameOf(values.paidBy)}` };
  return { shares };
}

/** How an expense is split: as in `expense`, or equally between everyone without one. */
function splitOf(
  members: GroupMember[],
  expense?: Pick<GroupExpense, 'split_type' | 'shares'>,
): Pick<FormValues, 'splitType' | 'included' | 'exact' | 'percent'> {
  const share = (id: string) => expense?.shares.find((s) => s.member_id === id);
  const record = <T,>(value: (id: string) => T) =>
    Object.fromEntries(members.map(({ id }) => [id, value(id)]));

  return {
    // Alone in a group, there is nobody to split with.
    splitType: (members.length > 1 && expense ? expense.split_type : 'equal') as SplitType,
    included: record((id) => (expense ? !!share(id) : true)),
    exact: record((id) =>
      expense?.split_type === 'exact' && share(id) ? formatAmountInput(share(id)!.amount) : '',
    ),
    percent: record((id) => (share(id)?.percent != null ? String(share(id)!.percent) : '')),
  };
}

/** Whether it is split in another way than equally between everyone. */
const isSplitUnusual = (expense: GroupExpense, members: GroupMember[]) =>
  expense.split_type !== 'equal' || expense.shares.length < members.length;

function initialValues(
  group: Group,
  myMemberId: string | undefined,
  expense?: GroupExpense,
  draft?: ExpenseDraft,
): FormValues {
  return {
    amount: expense ? formatAmountInput(expense.amount) : (draft?.amount ?? ''),
    categoryId: expense?.category_id ?? '',
    title: expense?.title ?? draft?.title ?? '',
    merchant: expense?.merchant ?? draft?.merchant ?? '',
    paidBy: expense?.paid_by ?? myMemberId ?? group.members[0].id,
    date: expense ? parseDateString(expense.expense_date) : (draft?.date ?? new Date()),
    ...splitOf(group.members, expense),
  };
}

type Props = {
  title: string;
  group: Group;
  userId: string;
  /** The expense being edited. Only read on the first render. */
  expense?: GroupExpense;
  /** Where it goes, with the other places to choose from. */
  addTo?: AddTo;
  /** What was filled in before switching here from another place. Only read on the first render. */
  draft?: ExpenseDraft;
  /** Asked just before saving; `false` leaves the form open. */
  onConfirm?: () => Promise<boolean>;
  /** Called once a new expense is saved, before the form closes. */
  onAdded?: (expense: AddedExpense) => void | Promise<void>;
  /** Shows a row for planning the same payment again. */
  repeatLater?: RepeatLater;
  /** Shows a delete button in the header. Call `close` once the expense is deleted. */
  onDelete?: (close: () => void) => void;
};

/** Full-screen form for adding or editing a group expense and how it is split. Closes itself after saving. */
export function GroupExpenseForm({
  title,
  group,
  userId,
  expense,
  addTo,
  draft,
  onConfirm,
  onAdded,
  repeatLater,
  onDelete,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const scroller = useRef<ScrollViewInstance>(null);
  const {
    categories,
    error: categoriesError,
    reload: reloadCategories,
  } = useGroupCategories(group.id, true);
  const merchants = useKnownMerchants(group.id);
  const members = group.members;
  const isMoving = isMove(addTo);
  const isNew = !expense && !isMoving;
  const recent = useRecentGroupExpenses(group.id, isNew);
  const myMemberId = members.find((member) => member.user_id === userId)?.id;

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    getValues,
    formState: { isSubmitting, isSubmitted, isDirty, submitCount, errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues(group, myMemberId, expense, draft),
  });
  const [amount, note, merchant, splitType, included, exact, percent, date, categoryId, paidBy] =
    useWatch({
      control,
      name: [
        'amount',
        'title',
        'merchant',
        'splitType',
        'included',
        'exact',
        'percent',
        'date',
        'categoryId',
        'paidBy',
      ],
    });
  // Until the categories load, the one chosen before switching here.
  const category = categories ? categories.find(({ id }) => id === categoryId) : draft?.category;
  useDraftCategory(draft, categories, (id) =>
    setValue('categoryId', id, { shouldDirty: !!expense }),
  );

  // Keeps what was changed before choosing another place and coming back.
  const applyDraft = useEffectEvent(() => {
    if (!expense || !draft) return;
    for (const name of ['amount', 'title', 'merchant', 'date'] as const) {
      setValue(name, draft[name], { shouldDirty: true });
    }
  });
  useEffect(() => applyDraft(), []);
  const hasOthers = members.length > 1;
  // Usually the user paid and it is split equally, so that is one line; anything else starts open,
  // and so does an expense moved here, as splitting it is often why.
  const [isSplitOpen, setIsSplitOpen] = useState(
    () => isMoving || (!!expense && isSplitUnusual(expense, members)),
  );
  const preview = previewShares({ amount, splitType, included, exact, percent }, members);

  const close = useConfirmDiscard(
    isMoving ||
      (expense || draft?.isSuggested ? isDirty : !!(amount || note.trim() || merchant.trim())),
    expense || isMoving ? 'Discard changes?' : 'Discard this expense?',
  );

  // Whose parts were typed, or saved before; the others share what is left.
  const [typed, setTyped] = useState<Record<PartType, string[]>>(() => ({
    exact: savedParts(expense, 'exact'),
    percent: savedParts(expense, 'percent'),
  }));

  function fillOthers(type: PartType, typedIds: string[]) {
    const { amount, included, [type]: parts } = getValues();
    const others = members.filter(({ id }) => !typedIds.includes(id));
    const sharing = others.filter(({ id }) => included[id]);
    const filled = fillParts(
      type === 'percent' ? 10000 : toPaise(readPart(amount)),
      typedIds.map((id) => toPaise(readPart(parts[id]))),
      sharing.length,
    );
    for (const { id } of others) {
      const part = filled[sharing.findIndex((member) => member.id === id)];
      setValue(`${type}.${id}`, part ? formatAmountInput(fromPaise(part)) : '');
    }
  }

  function changePart(type: PartType, id: string) {
    const included = getValues('included');
    const others = members.filter(
      (member) => member.id !== id && (included[member.id] || typed[type].includes(member.id)),
    );
    // Between two people, the other one always pays the rest.
    const typedIds = others.length === 1 ? [id] : [...new Set([...typed[type], id])];
    setTyped({ ...typed, [type]: typedIds });
    fillOthers(type, typedIds);
  }

  /** Fills in everything but the amount and who paid, which is usually the person adding it. */
  function repeat(recent: GroupExpense) {
    setValue('title', recent.title ?? '');
    setValue('merchant', recent.merchant ?? '');
    setValue('categoryId', recent.category_id, { shouldValidate: isSubmitted });
    // Someone in its split may have left since.
    const canSplit = recent.shares.every(({ member_id }) =>
      members.some(({ id }) => id === member_id),
    );
    const split = canSplit ? recent : undefined;
    const values = splitOf(members, split);
    for (const name of ['splitType', 'included', 'exact', 'percent'] as const) {
      setValue(name, values[name]);
    }
    setTyped({ exact: savedParts(split, 'exact'), percent: savedParts(split, 'percent') });
    clearErrors('root.split');
    setIsSplitOpen(!!split && isSplitUnusual(split, members));
  }

  const onSubmit = handleSubmit(async (values) => {
    const result = buildShares(values, members);
    if ('error' in result) {
      setIsSplitOpen(true);
      setError('root.split', { type: result.isSum ? 'sum' : 'split', message: result.error });
      return;
    }
    if (onConfirm && !(await onConfirm())) return;
    const { data: savedId, error } = await supabase.rpc('save_group_expense', {
      // The generated type says string, but the function creates an expense when given null.
      p_id: (expense?.id ?? null) as string,
      p_group_id: group.id,
      p_title: values.title,
      // Empty removes it; left out, the saved one would stay.
      p_merchant: values.merchant,
      p_category_id: values.categoryId,
      p_amount: parseAmount(values.amount),
      p_paid_by: values.paidBy,
      p_split_type: values.splitType,
      p_expense_date: toDateString(values.date),
      p_shares: result.shares,
    });
    if (error) {
      showDialog('Could not save expense', error.message);
      return;
    }
    if (!expense) {
      await onAdded?.({ id: savedId, amount: parseAmount(values.amount), groupId: group.id });
      if (!isMoving) skipReminderToday();
      // Not awaited: the form closes while the check runs.
      warnIfGroupOverBudget(group, {
        amount: parseAmount(values.amount),
        category_id: values.categoryId,
        expense_date: toDateString(values.date),
      });
    }

    close();
  });

  // The split is at the end of the form, so bring what is wrong with it into view.
  const splitError = errors.root?.split?.message;
  // Said by what is left to assign, which turns red.
  const isSumWrong = errors.root?.split?.type === 'sum';
  useEffect(() => {
    if (splitError) scroller.current?.scrollToEnd();
  }, [splitError, submitCount]);

  const nameOf = (member: GroupMember) => (member.user_id === userId ? 'You' : member.display_name);

  const payer = members.find(({ id }) => id === paidBy);
  const payerName = payer?.user_id === userId ? 'you' : payer?.display_name;
  // Shares of ₹100 between three differ by a paisa.
  const parts = [...preview.byMember.values()];
  const eachShare =
    splitType === 'equal' && preview.total > 0 && parts.length > 0
      ? `${parts.every((part) => part === parts[0]) ? '' : 'about '}${formatCurrency(fromPaise(Math.min(...parts)))} each`
      : null;

  return (
    <AmountFormScreen
      title={title}
      initialAmount={draft?.amount ?? (expense ? formatAmountInput(expense.amount) : '')}
      onAmountChange={(amount) => {
        clearErrors('root.split');
        setValue('amount', amount, { shouldDirty: true, shouldValidate: isSubmitted });
        if (splitType === 'exact') fillOthers('exact', typed.exact);
      }}
      amountError={errors.amount?.message}
      date={date}
      onDateChange={(date) => setValue('date', date, { shouldDirty: true })}
      addTo={
        addTo && {
          ...addTo,
          onChange: (id) => {
            const { amount, title, merchant, date } = getValues();
            addTo.onChange(id, { amount, title, merchant, date, category });
          },
        }
      }
      categoryIcon={category?.icon}
      isLong={hasOthers && isSplitOpen}
      extraHeight={(hasOthers ? SPLIT_LINE_HEIGHT : 0) + (repeatLater ? REPEAT_ROW_HEIGHT : 0)}
      recent={recent}
      onRepeat={isNew ? repeat : undefined}
      missing={!categoryId && 'Choose a category'}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      deleteLabel="Delete expense"
      onDelete={onDelete && (() => onDelete(close))}
      scrollRef={scroller}
    >
      <MerchantNoteFields
        control={control}
        notePlaceholder="e.g. Dinner at the beach"
        merchants={merchants}
        categoryId={categoryId}
        onCategoryChange={(id) => setValue('categoryId', id, { shouldValidate: isSubmitted })}
      >
        <CategoryField
          control={control}
          name="categoryId"
          categories={categories}
          loadError={categoriesError}
          onRetry={reloadCategories}
          onAdd={() => router.push(`/group/${group.id}/add-category`)}
        />

        {hasOthers && (
          <TouchableOpacity
            style={styles.splitLine}
            onPress={() => {
              Keyboard.dismiss();
              setIsSplitOpen(!isSplitOpen);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: isSplitOpen }}
            accessibilityHint="Shows who paid and how it is split"
          >
            <ThemedText style={styles.splitText} numberOfLines={2}>
              Paid by <ThemedText style={styles.splitChoice}>{payerName}</ThemedText> · Split{' '}
              <ThemedText style={styles.splitChoice}>{SPLIT_SUMMARY[splitType]}</ThemedText>
            </ThemedText>
            {eachShare && <ThemedText style={styles.each}>{eachShare}</ThemedText>}
            <Icon
              name={isSplitOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        )}

        {hasOthers && isSplitOpen && (
          <>
            <Controller
              control={control}
              name="paidBy"
              render={({ field }) => (
                <View style={styles.section}>
                  <ThemedText style={styles.label}>Paid by</ThemedText>
                  <View style={styles.chips} accessibilityRole="radiogroup">
                    {members.map((member) => (
                      <Chip
                        key={member.id}
                        label={nameOf(member)}
                        isSelected={field.value === member.id}
                        onPress={() => field.onChange(member.id)}
                      />
                    ))}
                  </View>
                </View>
              )}
            />
            <View style={styles.section}>
              <ThemedText style={styles.label}>Split</ThemedText>
              <Controller
                control={control}
                name="splitType"
                render={({ field }) => (
                  <View style={styles.chips} accessibilityRole="radiogroup">
                    {SPLIT_TYPES.map(({ value, label }) => (
                      <Chip
                        key={value}
                        label={label}
                        isSelected={field.value === value}
                        onPress={() => {
                          clearErrors('root.split');
                          field.onChange(value);
                          if (value !== 'equal') fillOthers(value, typed[value]);
                        }}
                      />
                    ))}
                  </View>
                )}
              />

              <View style={styles.card}>
                {members.map((member) => {
                  const paise = preview.byMember.get(member.id) ?? 0;
                  return (
                    <View key={member.id} style={styles.memberRow}>
                      {splitType === 'equal' ? (
                        <Controller
                          control={control}
                          name={`included.${member.id}`}
                          render={({ field }) => (
                            <TouchableOpacity
                              style={styles.memberMain}
                              onPress={() => {
                                clearErrors('root.split');
                                field.onChange(!field.value);
                                setTyped({ exact: [], percent: [] });
                              }}
                              accessibilityRole="checkbox"
                              accessibilityState={{ checked: !!field.value }}
                              accessibilityLabel={nameOf(member)}
                            >
                              <View style={[styles.checkBox, !!field.value && styles.checkBoxOn]}>
                                {field.value && (
                                  <Icon
                                    name="check"
                                    size={18}
                                    strokeWidth={2.6}
                                    color={theme.background}
                                  />
                                )}
                              </View>
                              <Avatar
                                name={member.display_name}
                                size={32}
                                isYou={member.user_id === userId}
                              />
                              <ThemedText style={styles.memberName} numberOfLines={1}>
                                {nameOf(member)}
                              </ThemedText>
                            </TouchableOpacity>
                          )}
                        />
                      ) : (
                        <View style={styles.memberMain}>
                          <Avatar
                            name={member.display_name}
                            size={32}
                            isYou={member.user_id === userId}
                          />
                          <View style={styles.memberText}>
                            <ThemedText style={styles.memberName} numberOfLines={1}>
                              {nameOf(member)}
                            </ThemedText>
                            {splitType === 'percent' && paise > 0 && (
                              <ThemedText style={styles.muted}>
                                {formatCurrency(fromPaise(paise))}
                              </ThemedText>
                            )}
                          </View>
                        </View>
                      )}

                      {splitType === 'equal' ? (
                        <ThemedText style={styles.shareAmount}>
                          {paise > 0 ? formatCurrency(fromPaise(paise)) : '—'}
                        </ThemedText>
                      ) : (
                        <Controller
                          control={control}
                          name={
                            splitType === 'exact' ? `exact.${member.id}` : `percent.${member.id}`
                          }
                          render={({ field }) => (
                            <View style={styles.shareInput}>
                              {splitType === 'exact' && (
                                <ThemedText style={styles.muted}>₹</ThemedText>
                              )}
                              <TextInput
                                style={[styles.shareText, { color: theme.text }]}
                                value={field.value}
                                onChangeText={(text) => {
                                  clearErrors('root.split');
                                  field.onChange(text);
                                  changePart(splitType, member.id);
                                }}
                                placeholder="0"
                                placeholderTextColor={theme.textSecondary}
                                keyboardType="decimal-pad"
                                accessibilityLabel={`${splitType === 'exact' ? 'Amount' : 'Percentage'} for ${nameOf(member)}`}
                              />
                              {splitType === 'percent' && (
                                <ThemedText style={styles.muted}>%</ThemedText>
                              )}
                            </View>
                          )}
                        />
                      )}
                    </View>
                  );
                })}

                {splitType === 'exact' &&
                  preview.total > 0 &&
                  preview.assigned !== preview.total && (
                    <ThemedText
                      style={[styles.remaining, isSumWrong && styles.remainingWrong]}
                      accessibilityRole={isSumWrong ? 'alert' : undefined}
                    >
                      {preview.assigned < preview.total
                        ? `${formatCurrency(fromPaise(preview.total - preview.assigned))} left to assign`
                        : `${formatCurrency(fromPaise(preview.assigned - preview.total))} too much`}
                    </ThemedText>
                  )}
                {splitType === 'percent' && preview.percentAssigned !== 10000 && (
                  <ThemedText
                    style={[styles.remaining, isSumWrong && styles.remainingWrong]}
                    accessibilityRole={isSumWrong ? 'alert' : undefined}
                  >
                    {preview.percentAssigned < 10000
                      ? `${(10000 - preview.percentAssigned) / 100}% left to assign`
                      : `${(preview.percentAssigned - 10000) / 100}% too much`}
                  </ThemedText>
                )}
              </View>
              {splitError && !isSumWrong && (
                <ThemedText style={styles.error}>{splitError}</ThemedText>
              )}
            </View>
          </>
        )}
        {repeatLater && <LinkRow icon="refresh" {...repeatLater} />}
      </MerchantNoteFields>
    </AmountFormScreen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    splitLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 54,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    splitText: {
      flex: 1,
      fontSize: 16,
      lineHeight: 21,
    },
    splitChoice: {
      fontSize: 16,
      lineHeight: 21,
      fontWeight: '700',
    },
    each: {
      fontSize: 15,
      color: theme.textSecondary,
    },
    section: {
      gap: 12,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      marginLeft: 4,
      color: theme.textSecondary,
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    card: {
      padding: 12,
      gap: 4,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
    },
    checkBox: {
      width: 22,
      height: 22,
      borderRadius: 5,
      borderWidth: 2,
      borderColor: theme.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkBoxOn: {
      borderColor: theme.accent,
      backgroundColor: theme.accent,
    },
    memberMain: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 48,
    },
    memberText: {
      flex: 1,
    },
    memberName: {
      flexShrink: 1,
      fontSize: 16,
      fontWeight: '600',
    },
    shareAmount: {
      fontSize: 15,
      fontWeight: '700',
    },
    shareInput: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      width: 120,
      height: 44,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.backgroundSelected,
    },
    shareText: {
      fontFamily: Fonts.body,
      flex: 1,
      height: '100%',
      fontSize: 16,
      textAlign: 'right',
    },
    muted: {
      color: theme.textSecondary,
    },
    remainingWrong: {
      color: theme.error,
    },
    remaining: {
      marginTop: 4,
      fontSize: 14,
      fontWeight: '600',
      textAlign: 'right',
      color: theme.warning,
    },
    error: {
      fontSize: 13,
      marginLeft: 4,
      color: theme.error,
    },
  });
