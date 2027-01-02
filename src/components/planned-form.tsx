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
import { DateField } from '@/components/ui/DateField';
import type { PlannedFields } from '@/data/personal/types';
import { useCategories } from '@/hooks/use-categories';
import { useConfirmDiscard } from '@/hooks/use-confirm-discard';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroups } from '@/hooks/use-groups';
import { useKnownMerchants } from '@/hooks/use-known-merchants';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, parseAmount } from '@/utils/amount';
import { toDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { MERCHANT_MAX_LENGTH } from '@/utils/merchant';
import { REPEAT_LABELS } from '@/utils/planned';
import { REPEATS, type Repeat } from '@/utils/repeat-dates';

/** Height of the row for how often it repeats. */
const ROW_HEIGHT = 58;

const schema = z
  .object({
    amount: amountSchema,
    categoryId: z.string().min(1, 'Choose a category'),
    title: z.string().trim().max(100, 'Keep it under 100 characters'),
    merchant: z.string().trim().max(MERCHANT_MAX_LENGTH),
    date: z.date(),
    repeat: z.enum(REPEATS),
    endDate: z.date().nullable(),
  })
  .refine(
    ({ date, repeat, endDate }) =>
      repeat === 'never' || !endDate || toDateString(endDate) >= toDateString(date),
    { path: ['endDate'], message: 'Choose a day after the due date' },
  );

/** What is filled in, kept when another place is chosen. */
export type PlannedDraft = ExpenseDraft & { repeat: Repeat; endDate: Date | null };

type Props = {
  title: string;
  /** `PERSONAL` or a group's ID. Only read on the first render, like `initialDraft`. */
  initialPlace?: string;
  initialDraft: PlannedDraft;
  onSave: (fields: PlannedFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Shows a delete button in the header. Call `close` once it is deleted. */
  onDelete?: (close: () => void) => void;
};

/** Full-screen form for a payment to come, in Personal or a group. Closes itself after saving. */
export function PlannedForm({
  title,
  initialPlace = PERSONAL,
  initialDraft,
  onSave,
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
      onDelete={onDelete}
    />
  );
}

type PlaceFormProps = Pick<Props, 'title' | 'onSave' | 'onDelete'> & {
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
      endDate: draft.endDate,
    },
  });
  const [date, categoryId, repeat, endDate] = useWatch({
    control,
    name: ['date', 'categoryId', 'repeat', 'endDate'],
  });
  const close = useConfirmDiscard(hasChanges || isDirty, 'Discard changes?');

  // Until the categories load, the one chosen before.
  const category = categories ? categories.find(({ id }) => id === categoryId) : draft.category;
  useDraftCategory(draft, categories, (id) => setValue('categoryId', id));

  const changeCategory = (id: string) =>
    setValue('categoryId', id, { shouldDirty: true, shouldValidate: isSubmitted });
  const changeEndDate = (endDate: Date | null) =>
    setValue('endDate', endDate, { shouldDirty: true, shouldValidate: isSubmitted });

  const onSubmit = handleSubmit(async (values) => {
    const { error } = await onSave({
      amount: parseAmount(values.amount),
      title: values.title || null,
      merchant: values.merchant || null,
      category_id: groupId ? null : values.categoryId,
      group_id: groupId,
      group_category_id: groupId ? values.categoryId : null,
      repeat: values.repeat,
      due_date: toDateString(values.date),
      end_date: values.repeat !== 'never' && values.endDate ? toDateString(values.endDate) : null,
    });
    if (error) {
      showDialog('Could not save payment', error.message);
      return;
    }
    close();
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
            const { amount, title, merchant, date, repeat, endDate } = getValues();
            onPlaceChange(id, { amount, title, merchant, date, repeat, endDate, category });
          },
        }
      }
      categoryIcon={category?.icon}
      // When it ends is below, so the keypad makes room for that.
      isLong={repeats}
      extraHeight={ROW_HEIGHT}
      missing={!categoryId && 'Choose a category'}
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
                  onPress={() => setValue('repeat', value, { shouldDirty: true })}
                />
              ))}
            </View>
          </View>
          {repeats && (
            <View style={rowStyle}>
              <ThemedText style={{ color: theme.textSecondary }}>Ends</ThemedText>
              <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Ends">
                <Chip label="Never" isSelected={!endDate} onPress={() => changeEndDate(null)} />
                <Chip
                  label="On a date"
                  isSelected={!!endDate}
                  onPress={() => {
                    if (endDate) return;
                    changeEndDate(
                      new Date(date.getFullYear() + 1, date.getMonth(), date.getDate()),
                    );
                  }}
                />
              </View>
            </View>
          )}
          {repeats && endDate && (
            <DateField
              label="Last day"
              value={endDate}
              onChange={changeEndDate}
              minimumDate={date}
            />
          )}
          {repeats && errors.endDate && (
            <ThemedText style={[styles.error, { color: theme.error }]} accessibilityRole="alert">
              {errors.endDate.message}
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
  error: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
  },
});
