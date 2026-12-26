import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from 'react-native';
import { z } from 'zod';

import { CategoryField } from '@/components/category-field';
import { useDraftCategory, type AddTo, type ExpenseDraft } from '@/components/add-to-row';
import { AmountFormScreen } from '@/components/amount-form-screen';
import { NoteInput } from '@/components/ui/NoteInput';
import type { ExpenseFields } from '@/data/personal/types';
import { useCategories } from '@/hooks/use-categories';
import { amountSchema, parseAmount } from '@/utils/amount';
import { toDateString } from '@/utils/date';

const expenseSchema = z.object({
  amount: amountSchema,
  categoryId: z.string().min(1, 'Choose a category'),
  title: z.string().trim().max(100, 'Keep it under 100 characters'),
  date: z.date(),
});

type FormValues = z.infer<typeof expenseSchema>;

type Props = {
  title: string;
  /** Existing values when editing. Only read on the first render. */
  initialValues?: FormValues;
  /** For a new expense: where it goes, with the other places to choose from. */
  addTo?: AddTo;
  /** What was filled in before switching here from another place. Only read on the first render. */
  draft?: ExpenseDraft;
  onSave: (fields: ExpenseFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
};

/** Full-screen form for adding or editing an expense. Closes itself after saving. */
export function ExpenseForm({ title, initialValues, addTo, draft, onSave, onDelete }: Props) {
  const router = useRouter();
  const { categories, error: categoriesError, reload } = useCategories();
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting, isSubmitted, errors },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: initialValues ?? {
      amount: draft?.amount ?? '',
      categoryId: '',
      title: draft?.title ?? '',
      date: draft?.date ?? new Date(),
    },
  });

  const onSubmit = handleSubmit(async ({ amount, categoryId, title, date }) => {
    const { error } = await onSave({
      amount: parseAmount(amount),
      category_id: categoryId,
      title: title || null,
      expense_date: toDateString(date),
    });

    if (error) {
      Alert.alert('Could not save expense', error.message);
      return;
    }
    router.back();
  });

  const [date, categoryId] = useWatch({ control, name: ['date', 'categoryId'] });
  // Until the categories load, the one chosen before switching here.
  const category = categories ? categories.find(({ id }) => id === categoryId) : draft?.category;
  useDraftCategory(draft, categories, (id) => setValue('categoryId', id));

  return (
    <AmountFormScreen
      title={title}
      initialAmount={initialValues?.amount ?? draft?.amount ?? ''}
      onAmountChange={(amount) => setValue('amount', amount, { shouldValidate: isSubmitted })}
      amountError={errors.amount?.message}
      date={date}
      onDateChange={(date) => setValue('date', date)}
      addTo={
        addTo && {
          ...addTo,
          onChange: (id) => {
            const { amount, title, date } = getValues();
            addTo.onChange(id, { amount, title, date, category });
          },
        }
      }
      categoryIcon={category?.icon}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      deleteLabel="Delete expense"
      onDelete={onDelete}
    >
      <NoteInput control={control} name="title" placeholder="e.g. Lunch with team" />

      <CategoryField
        control={control}
        name="categoryId"
        categories={categories}
        loadError={categoriesError}
        onRetry={reload}
        onAdd={() => router.push('/personal/add-category')}
      />
    </AmountFormScreen>
  );
}
