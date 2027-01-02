import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { PERSONAL, useDraftCategory, type ExpenseDraft } from '@/components/add-to-row';
import { AmountFormScreen } from '@/components/amount-form-screen';
import { CategoryField } from '@/components/category-field';
import { MerchantNoteFields } from '@/components/merchant-note-fields';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/Chip';
import { CountField } from '@/components/ui/CountField';
import { DateField } from '@/components/ui/DateField';
import type { PlannedFields } from '@/data/personal/types';
import { useCategories } from '@/hooks/use-categories';
import { useConfirmDiscard } from '@/hooks/use-confirm-discard';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroups } from '@/hooks/use-groups';
import { useKnownMerchants } from '@/hooks/use-known-merchants';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, parseAmount } from '@/utils/amount';
import { parseDateString, toDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { MERCHANT_MAX_LENGTH } from '@/utils/merchant';
import { describeSchedule, REPEAT_LABELS } from '@/utils/planned';
import {
  lastDueDate,
  nextDueDate,
  REPEATS,
  type Repeat,
  type Schedule,
} from '@/utils/repeat-dates';

/** Height of the row for how often it repeats. */
const ROW_HEIGHT = 58;
/** How often a payment can repeat, and what is filled in first. */
const MAX_COUNT = 999;
const USUAL_COUNT = '12';

const schema = z
  .object({
    amount: amountSchema,
    categoryId: z.string().min(1, 'Choose a category'),
    title: z.string().trim().max(100, 'Keep it under 100 characters'),
    merchant: z.string().trim().max(MERCHANT_MAX_LENGTH),
    date: z.date(),
    repeat: z.enum(REPEATS),
    ends: z.enum(['never', 'count', 'date']),
    count: z.string(),
    endDate: z.date().nullable(),
  })
  .refine(
    ({ date, repeat, ends, endDate }) =>
      repeat === 'never' ||
      ends !== 'date' ||
      (!!endDate && toDateString(endDate) >= toDateString(date)),
    { path: ['endDate'], message: 'Choose a day after the due date' },
  )
  .refine(
    ({ repeat, ends, count }) =>
      repeat === 'never' || ends !== 'count' || (Number(count) >= 1 && Number(count) <= MAX_COUNT),
    { path: ['count'], message: `Enter a number from 1 to ${MAX_COUNT}` },
  );

type Ends = z.infer<typeof schema>['ends'];

type FormValues = z.infer<typeof schema>;

const ENDS_LABELS: Record<Ends, string> = {
  never: 'Never',
  count: 'Number of times',
  date: 'On a date',
};

/** When an expense of `day` is first due again. */
export const firstAfter = (day: string, repeat: Repeat) =>
  nextDueDate({ start_date: day, repeat, end_date: null }, toDateString(new Date()));

/** What is filled in, kept when another place is chosen. */
export type PlannedDraft = ExpenseDraft & {
  repeat: Repeat;
  /** `never` if left out. */
  ends?: Ends;
  /** How many payments, with the one on `date`. */
  count?: string;
  endDate: Date | null;
  /** What its dates are counted from, as long as the due date and repeat stay the same. */
  schedule?: Pick<Schedule, 'start_date' | 'next_date' | 'repeat'>;
  /** The day of the expense it repeats. The first due date follows from it until one is chosen. */
  repeatOf?: string;
};

type Props = {
  title: string;
  /** `PERSONAL` or a group's ID. Only read on the first render, like `initialDraft`. */
  initialPlace?: string;
  initialDraft: PlannedDraft;
  onSave: (fields: PlannedFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Called after saving, once the form has closed. */
  onSaved?: (fields: PlannedFields) => void;
  /** Shows a delete button in the header. Call `close` once it is deleted. */
  onDelete?: (close: () => void) => void;
};

/** Full-screen form for a payment to come, in Personal or a group. Closes itself after saving. */
export function PlannedForm({
  title,
  initialPlace = PERSONAL,
  initialDraft,
  onSave,
  onSaved,
  onDelete,
}: Props) {
  const { groups } = useGroups();
  const [place, setPlace] = useState(initialPlace);
  const [draft, setDraft] = useState(initialDraft);

  return (
    <PlaceForm
      // Each place has its own categories and merchants.
      key={place}
      title={title}
      place={place}
      places={groups?.length ? [{ id: PERSONAL, name: 'Personal' }, ...groups] : undefined}
      onPlaceChange={(place, draft) => {
        setDraft(draft);
        setPlace(place);
      }}
      draft={draft}
      hasChanges={draft !== initialDraft}
      onSave={onSave}
      onSaved={onSaved}
      onDelete={onDelete}
    />
  );
}

type PlaceFormProps = Pick<Props, 'title' | 'onSave' | 'onSaved' | 'onDelete'> & {
  place: string;
  /** Left out for people without groups. */
  places?: { id: string; name: string }[];
  onPlaceChange: (place: string, draft: PlannedDraft) => void;
  draft: PlannedDraft;
  /** Whether something was changed before another place was chosen. */
  hasChanges: boolean;
};

function PlaceForm({
  title,
  place,
  places,
  onPlaceChange,
  draft,
  hasChanges,
  onSave,
  onSaved,
  onDelete,
}: PlaceFormProps) {
  const theme = useTheme();
  const router = useRouter();
  const groupId = place === PERSONAL ? null : place;
  const personal = useCategories(true);
  const shared = useGroupCategories(groupId, true);
  const { categories, error: categoriesError, reload } = groupId ? shared : personal;
  const merchants = useKnownMerchants(groupId ?? undefined);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting, isSubmitted, isDirty, errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: draft.amount,
      categoryId: '',
      title: draft.title,
      merchant: draft.merchant,
      date: draft.date,
      repeat: draft.repeat,
      ends: draft.ends ?? 'never',
      count: draft.count ?? USUAL_COUNT,
      endDate: draft.endDate,
    },
  });
  const [amount, date, categoryId, repeat, ends, count, endDate] = useWatch({
    control,
    name: ['amount', 'date', 'categoryId', 'repeat', 'ends', 'count', 'endDate'],
  });
  const close = useConfirmDiscard(hasChanges || isDirty, 'Discard changes?');

  // Until the categories load, the one chosen before.
  const category = categories ? categories.find(({ id }) => id === categoryId) : draft.category;
  useDraftCategory(draft, categories, (id) => setValue('categoryId', id));

  const changeCategory = (id: string) =>
    setValue('categoryId', id, { shouldDirty: true, shouldValidate: isSubmitted });
  const changeEndDate = (endDate: Date) =>
    setValue('endDate', endDate, { shouldDirty: true, shouldValidate: isSubmitted });
  function changeEnds(ends: Ends) {
    if (ends === 'date' && !endDate) {
      changeEndDate(new Date(date.getFullYear() + 1, date.getMonth(), date.getDate()));
    }
    setValue('ends', ends, { shouldDirty: true, shouldValidate: isSubmitted });
  }

  function changeRepeat(repeat: Repeat) {
    setValue('repeat', repeat, { shouldDirty: true });
    const { repeatOf } = draft;
    if (!repeatOf) return;
    const isChosen = !REPEATS.some((other) => firstAfter(repeatOf, other) === toDateString(date));
    const first = firstAfter(repeatOf, repeat);
    if (first && !isChosen) setValue('date', parseDateString(first), { shouldDirty: true });
  }

  /** When it is due. A number of payments is kept as the date of the last one. */
  function toSchedule(values: Pick<FormValues, 'date' | 'repeat' | 'ends' | 'count' | 'endDate'>) {
    const { repeat, ends, endDate } = values;
    const due = toDateString(values.date);
    const { schedule: before, repeatOf } = draft;
    const isSame = before?.next_date === due && before.repeat === repeat;
    const isFromExpense = !!repeatOf && repeat !== 'never' && firstAfter(repeatOf, repeat) === due;
    const schedule: Schedule = {
      // Keeps the 31st after a shorter month.
      start_date: isSame ? before.start_date : isFromExpense ? repeatOf : due,
      next_date: due,
      repeat,
      end_date: null,
    };
    if (repeat === 'never' || ends === 'never') return schedule;
    const end_date =
      ends === 'count'
        ? lastDueDate(schedule, Number(values.count))
        : endDate && toDateString(endDate);
    return { ...schedule, end_date };
  }
  const isCountValid = Number(count) >= 1 && Number(count) <= MAX_COUNT;

  const onSubmit = handleSubmit(async (values) => {
    const schedule = toSchedule(values);
    const fields: PlannedFields = {
      amount: parseAmount(values.amount),
      title: values.title || null,
      merchant: values.merchant || null,
      category_id: groupId ? null : values.categoryId,
      group_id: groupId,
      group_category_id: groupId ? values.categoryId : null,
      repeat: values.repeat,
      start_date: schedule.start_date,
      due_date: schedule.next_date,
      end_date: schedule.end_date,
    };
    const { error } = await onSave(fields);
    if (error) {
      showDialog('Could not save payment', error.message);
      return;
    }
    close();
    onSaved?.(fields);
  });

  const repeats = repeat !== 'never';
  const rowStyle = [styles.row, { borderTopColor: theme.surfaceContainerHigh }];

  return (
    <AmountFormScreen
      title={title}
      initialAmount={draft.amount}
      onAmountChange={(amount) =>
        setValue('amount', amount, { shouldDirty: true, shouldValidate: isSubmitted })
      }
      amountError={errors.amount?.message}
      date={date}
      onDateChange={(date) =>
        setValue('date', date, { shouldDirty: true, shouldValidate: isSubmitted })
      }
      dateLabel="Due date"
      canBeFuture
      addTo={
        places && {
          places,
          value: place,
          onChange: (id) => {
            const { categoryId: _, ...values } = getValues();
            onPlaceChange(id, {
              ...values,
              category,
              schedule: draft.schedule,
              repeatOf: draft.repeatOf,
            });
          },
        }
      }
      categoryIcon={category?.icon}
      // When it ends is below, so the keypad makes room for that.
      isLong={repeats}
      extraHeight={ROW_HEIGHT}
      missing={!categoryId && 'Choose a category'}
      // Nothing is spent yet, so a new one doesn't say "Save ₹99 to Personal" like an expense.
      describeSave={
        onDelete
          ? () => 'Save changes'
          : (amount) =>
              repeats ? `Repeat ${amount} ${REPEAT_LABELS[repeat].toLowerCase()}` : `Plan ${amount}`
      }
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      deleteLabel="Delete payment"
      onDelete={onDelete && (() => onDelete(close))}
    >
      <MerchantNoteFields
        control={control}
        notePlaceholder="e.g. Rent"
        merchants={merchants}
        categoryId={categoryId}
        onCategoryChange={changeCategory}
      >
        <CategoryField
          control={control}
          name="categoryId"
          categories={categories}
          loadError={categoriesError}
          onRetry={reload}
          onAdd={() =>
            router.push(groupId ? `/group/${groupId}/add-category` : '/personal/add-category')
          }
        />
        <View>
          <View style={rowStyle}>
            <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Repeats">
              {REPEATS.map((value) => (
                <Chip
                  key={value}
                  label={REPEAT_LABELS[value]}
                  isSelected={value === repeat}
                  onPress={() => changeRepeat(value)}
                />
              ))}
            </View>
          </View>
          {repeats && (
            <View style={rowStyle}>
              <ThemedText style={{ color: theme.textSecondary }}>Ends</ThemedText>
              <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Ends">
                {(['never', 'count', 'date'] as const).map((value) => (
                  <Chip
                    key={value}
                    label={ENDS_LABELS[value]}
                    isSelected={value === ends}
                    onPress={() => changeEnds(value)}
                  />
                ))}
              </View>
            </View>
          )}
          {repeats && ends === 'count' && (
            <CountField
              label={onDelete ? 'Payments left' : 'Number of payments'}
              value={count}
              onChange={(count) =>
                setValue('count', count, { shouldDirty: true, shouldValidate: isSubmitted })
              }
              max={MAX_COUNT}
            />
          )}
          {repeats && ends === 'date' && endDate && (
            <DateField
              label="Last day"
              value={endDate}
              onChange={changeEndDate}
              minimumDate={date}
            />
          )}
          {repeats && (errors.count ?? errors.endDate) && (
            <ThemedText style={[styles.error, { color: theme.error }]} accessibilityRole="alert">
              {(errors.count ?? errors.endDate)?.message}
            </ThemedText>
          )}
          {(ends !== 'count' || isCountValid) && (
            <ThemedText style={[styles.summary, { color: theme.textSecondary }]}>
              {describeSchedule(
                toSchedule({ date, repeat, ends, count, endDate }),
                parseAmount(amount) || 0,
              )}{' '}
              {repeats ? 'Each one counts' : 'It counts'} as spent once you mark it as paid.
            </ThemedText>
          )}
        </View>
      </MerchantNoteFields>
    </AmountFormScreen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: ROW_HEIGHT,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  chips: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  summary: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
  },
});
