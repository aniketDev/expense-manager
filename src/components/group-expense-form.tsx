import { zodResolver } from '@hookform/resolvers/zod';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { z } from 'zod';

import { CategoryPicker } from '@/components/category-picker';
import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { DateField } from '@/components/ui/DateField';
import { FormInput } from '@/components/ui/FormInput';
import type { Theme } from '@/constants/theme';
import { useGroupCategories } from '@/hooks/use-group-categories';
import type { GroupExpense } from '@/hooks/use-group-expenses';
import type { Group, GroupMember } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, formatAmountInput, parseAmount } from '@/utils/amount';
import { warnIfGroupOverBudget } from '@/utils/budget-warning';
import { parseDateString, toDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import {
  SPLIT_TYPES,
  fromPaise,
  splitByPercent,
  splitEqually,
  toPaise,
  type SplitType,
} from '@/utils/split';
import { supabase } from '@/utils/supabase';

const AMOUNT_PATTERN = /^\d{1,10}([.,]\d{0,2})?$/;
const PERCENT_PATTERN = /^\d{1,3}([.,]\d{0,2})?$/;

const schema = z.object({
  amount: amountSchema,
  categoryId: z.string().min(1, 'Choose a category'),
  title: z.string().trim().max(100, 'Keep it under 100 characters'),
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
): { shares: Share[] } | { error: string } {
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
      return value !== '' && (!PERCENT_PATTERN.test(value) || parseAmount(value) > 100);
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
    };
  }
  if (percentAssigned !== 10000) {
    return { error: `The percentages add up to ${percentAssigned / 100}%, not 100%` };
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

function initialValues(
  group: Group,
  myMemberId: string | undefined,
  expense?: GroupExpense,
): FormValues {
  const share = (id: string) => expense?.shares.find((s) => s.member_id === id);
  const record = <T,>(value: (id: string) => T) =>
    Object.fromEntries(group.members.map(({ id }) => [id, value(id)]));

  return {
    amount: expense ? formatAmountInput(expense.amount) : '',
    categoryId: expense?.category_id ?? '',
    title: expense?.title ?? '',
    paidBy: expense?.paid_by ?? myMemberId ?? group.members[0].id,
    date: expense ? parseDateString(expense.expense_date) : new Date(),
    splitType: (expense?.split_type ?? 'equal') as SplitType,
    included: record((id) => (expense ? !!share(id) : true)),
    exact: record((id) =>
      expense?.split_type === 'exact' && share(id) ? formatAmountInput(share(id)!.amount) : '',
    ),
    percent: record((id) => (share(id)?.percent != null ? String(share(id)!.percent) : '')),
  };
}

type Props = {
  title: string;
  submitLabel: string;
  group: Group;
  userId: string;
  /** The expense being edited. Only read on the first render. */
  expense?: GroupExpense;
  onDelete?: () => void;
};

/** Full-screen form for adding or editing a group expense and how it is split. Closes itself after saving. */
export function GroupExpenseForm({ title, submitLabel, group, userId, expense, onDelete }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const {
    categories,
    error: categoriesError,
    reload: reloadCategories,
  } = useGroupCategories(group.id);
  const members = group.members;
  const myMemberId = members.find((member) => member.user_id === userId)?.id;

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { isSubmitting, errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues(group, myMemberId, expense),
  });
  const [amount, splitType, included, exact, percent] = useWatch({
    control,
    name: ['amount', 'splitType', 'included', 'exact', 'percent'],
  });
  const preview = previewShares({ amount, splitType, included, exact, percent }, members);

  const onSubmit = handleSubmit(async (values) => {
    const result = buildShares(values, members);
    if ('error' in result) {
      setError('root.split', { message: result.error });
      return;
    }
    const { error } = await supabase.rpc('save_group_expense', {
      // The generated type says string, but the function creates an expense when given null.
      p_id: (expense?.id ?? null) as string,
      p_group_id: group.id,
      p_title: values.title,
      p_category_id: values.categoryId,
      p_amount: parseAmount(values.amount),
      p_paid_by: values.paidBy,
      p_split_type: values.splitType,
      p_expense_date: toDateString(values.date),
      p_shares: result.shares,
    });
    if (error) {
      Alert.alert('Could not save expense', error.message);
      return;
    }
    if (!expense) {
      // Not awaited: the form closes while the check runs.
      warnIfGroupOverBudget(group, {
        amount: parseAmount(values.amount),
        category_id: values.categoryId,
        expense_date: toDateString(values.date),
      });
    }

    router.back();
  });

  const nameOf = (member: GroupMember) => (member.user_id === userId ? 'You' : member.display_name);

  return (
    <FormScreen
      title={title}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={onDelete}
    >
      <FormInput
        control={control}
        name="amount"
        label="Amount"
        icon="currency-rupee"
        placeholder="0.00"
        keyboardType="decimal-pad"
      />
      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState: { error } }) => (
          <View style={styles.section}>
            <ThemedText style={styles.label}>Category</ThemedText>
            {categories ? (
              <CategoryPicker
                categories={categories}
                value={field.value}
                onChange={field.onChange}
              />
            ) : categoriesError ? (
              <TouchableOpacity onPress={reloadCategories} accessibilityRole="button">
                <ThemedText style={styles.error}>
                  Could not load categories. Tap to try again.
                </ThemedText>
              </TouchableOpacity>
            ) : (
              <ActivityIndicator color={theme.primary} />
            )}
            {error && <ThemedText style={styles.error}>{error.message}</ThemedText>}
          </View>
        )}
      />

      <Controller
        control={control}
        name="date"
        render={({ field }) => (
          <DateField
            label="Date"
            value={field.value}
            onChange={field.onChange}
            maximumDate={new Date()}
          />
        )}
      />

      <FormInput
        control={control}
        name="title"
        label="Title (optional)"
        icon="title"
        placeholder="e.g. Dinner at the beach"
        maxLength={100}
      />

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
                        }}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: !!field.value }}
                        accessibilityLabel={nameOf(member)}
                      >
                        <MaterialIcons
                          name={field.value ? 'check-box' : 'check-box-outline-blank'}
                          size={24}
                          color={field.value ? theme.secondary : theme.textSecondary}
                        />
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
                    name={splitType === 'exact' ? `exact.${member.id}` : `percent.${member.id}`}
                    render={({ field }) => (
                      <View style={styles.shareInput}>
                        {splitType === 'exact' && <ThemedText style={styles.muted}>₹</ThemedText>}
                        <TextInput
                          style={[styles.shareText, { color: theme.text }]}
                          value={field.value}
                          onChangeText={(text) => {
                            clearErrors('root.split');
                            field.onChange(text);
                          }}
                          placeholder="0"
                          placeholderTextColor={theme.textSecondary}
                          keyboardType="decimal-pad"
                          accessibilityLabel={`${splitType === 'exact' ? 'Amount' : 'Percentage'} for ${nameOf(member)}`}
                        />
                        {splitType === 'percent' && <ThemedText style={styles.muted}>%</ThemedText>}
                      </View>
                    )}
                  />
                )}
              </View>
            );
          })}

          {splitType === 'exact' && preview.total > 0 && preview.assigned !== preview.total && (
            <ThemedText style={styles.remaining}>
              {preview.assigned < preview.total
                ? `${formatCurrency(fromPaise(preview.total - preview.assigned))} left to assign`
                : `${formatCurrency(fromPaise(preview.assigned - preview.total))} too much`}
            </ThemedText>
          )}
          {splitType === 'percent' && preview.percentAssigned !== 10000 && (
            <ThemedText style={styles.remaining}>
              {preview.percentAssigned < 10000
                ? `${(10000 - preview.percentAssigned) / 100}% left to assign`
                : `${(preview.percentAssigned - 10000) / 100}% too much`}
            </ThemedText>
          )}
        </View>
        {errors.root?.split && (
          <ThemedText style={styles.error}>{errors.root.split.message}</ThemedText>
        )}
      </View>
    </FormScreen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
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
      flex: 1,
      height: '100%',
      fontSize: 16,
      textAlign: 'right',
    },
    muted: {
      color: theme.textSecondary,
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
