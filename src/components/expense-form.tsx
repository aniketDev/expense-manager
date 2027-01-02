import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { CategoryField } from '@/components/category-field';
import { isMove, useDraftCategory, type AddTo, type ExpenseDraft } from '@/components/add-to-row';
import { AmountFormScreen } from '@/components/amount-form-screen';
import { MerchantNoteFields } from '@/components/merchant-note-fields';
import { LinkRow } from '@/components/ui/LinkRow';
import type { ExpenseFields } from '@/data/personal/types';
import { useCategories } from '@/hooks/use-categories';
import { useConfirmDiscard } from '@/hooks/use-confirm-discard';
import { useKnownMerchants } from '@/hooks/use-known-merchants';
import { useRecentExpenses } from '@/hooks/use-recent-expenses';
import type { RepeatLater } from '@/hooks/use-repeat-later';
import { amountSchema, parseAmount } from '@/utils/amount';
import { toDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { MERCHANT_MAX_LENGTH } from '@/utils/merchant';
import { skipReminderToday } from '@/utils/reminder';

const expenseSchema = z.object({
  amount: amountSchema,
  categoryId: z.string().min(1, 'Choose a category'),
  title: z.string().trim().max(100, 'Keep it under 100 characters'),
  merchant: z.string().trim().max(MERCHANT_MAX_LENGTH),
  date: z.date(),
});

/** Height of the row for repeating it, with the space above. */
export const REPEAT_ROW_HEIGHT = 70;

type FormValues = z.infer<typeof expenseSchema>;

type Props = {
  title: string;
  /** Existing values when editing. Only read on the first render. */
  initialValues?: FormValues;
  /** Where it goes, with the other places to choose from. */
  addTo?: AddTo;
  /** What was filled in before switching here from another place. Only read on the first render. */
  draft?: ExpenseDraft;
  /** Asked just before saving; `false` leaves the form open. */
  onConfirm?: () => Promise<boolean>;
  onSave: (fields: ExpenseFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Shows a row for planning the same payment again. */
  repeatLater?: RepeatLater;
  /** Shows a delete button in the header. Call `close` once the expense is deleted. */
  onDelete?: (close: () => void) => void;
};

/** Full-screen form for adding or editing an expense. Closes itself after saving. */
export function ExpenseForm({
  title,
  initialValues,
  addTo,
  draft,
  onConfirm,
  onSave,
  repeatLater,
  onDelete,
}: Props) {
  const isMoving = isMove(addTo);
  const router = useRouter();
  const { categories, error: categoriesError, reload } = useCategories(true);
  const merchants = useKnownMerchants();
  const recent = useRecentExpenses(!initialValues && !isMoving);
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting, isSubmitted, isDirty, errors },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: initialValues ?? {
      amount: draft?.amount ?? '',
      categoryId: '',
      title: draft?.title ?? '',
      merchant: draft?.merchant ?? '',
      date: draft?.date ?? new Date(),
    },
  });

  const [amount, note, merchant, date, categoryId] = useWatch({
    control,
    name: ['amount', 'title', 'merchant', 'date', 'categoryId'],
  });
  const close = useConfirmDiscard(
    isMoving ||
      (initialValues || draft?.isSuggested
        ? isDirty
        : !!(amount || note.trim() || merchant.trim())),
    initialValues || isMoving ? 'Discard changes?' : 'Discard this expense?',
  );

  const onSubmit = handleSubmit(async ({ amount, categoryId, title, merchant, date }) => {
    if (onConfirm && !(await onConfirm())) return;
    const { error } = await onSave({
      amount: parseAmount(amount),
      category_id: categoryId,
      title: title || null,
      merchant: merchant || null,
      expense_date: toDateString(date),
    });

    if (error) {
      showDialog('Could not save expense', error.message);
      return;
    }
    if (!initialValues && !isMoving) skipReminderToday();
    close();
  });

  // Until the categories load, the one chosen before switching here.
  const category = categories ? categories.find(({ id }) => id === categoryId) : draft?.category;
  useDraftCategory(draft, categories, (id) =>
    setValue('categoryId', id, { shouldDirty: !!initialValues }),
  );

  // Keeps what was changed before choosing another place and coming back.
  const applyDraft = useEffectEvent(() => {
    if (!initialValues || !draft) return;
    for (const name of ['amount', 'title', 'merchant', 'date'] as const) {
      setValue(name, draft[name], { shouldDirty: true });
    }
  });
  useEffect(() => applyDraft(), []);

  return (
    <AmountFormScreen
      title={title}
      initialAmount={draft?.amount ?? initialValues?.amount ?? ''}
      onAmountChange={(amount) =>
        setValue('amount', amount, { shouldDirty: true, shouldValidate: isSubmitted })
      }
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
      recent={recent}
      onRepeat={
        initialValues || isMoving
          ? undefined
          : ({ title, merchant, category }) => {
              setValue('title', title ?? '');
              setValue('merchant', merchant ?? '');
              setValue('categoryId', category.id, { shouldValidate: isSubmitted });
            }
      }
      extraHeight={repeatLater ? REPEAT_ROW_HEIGHT : 0}
      missing={!categoryId && 'Choose a category'}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      deleteLabel="Delete expense"
      onDelete={onDelete && (() => onDelete(close))}
    >
      <MerchantNoteFields
        control={control}
        notePlaceholder="e.g. Lunch with team"
        merchants={merchants}
        categoryId={categoryId}
        onCategoryChange={(id) => setValue('categoryId', id, { shouldValidate: isSubmitted })}
      >
        <CategoryField
          control={control}
          name="categoryId"
          categories={categories}
          loadError={categoriesError}
          onRetry={reload}
          onAdd={() => router.push('/personal/add-category')}
        />
        {repeatLater && <LinkRow icon="refresh" {...repeatLater} />}
      </MerchantNoteFields>
    </AmountFormScreen>
  );
}
