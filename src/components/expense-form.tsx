import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from 'react-native';
import { z } from 'zod';

import { CategoryField } from '@/components/category-field';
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
  onSave: (fields: ExpenseFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
};

/** Full-screen form for adding or editing an expense. Closes itself after saving. */
export function ExpenseForm({ title, initialValues, onSave, onDelete }: Props) {
  const router = useRouter();
  const { categories, error: categoriesError, reload } = useCategories();
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting, isSubmitted, errors },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: initialValues ?? {
      amount: '',
      categoryId: '',
      title: '',
      date: new Date(),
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

  return (
    <AmountFormScreen
      title={title}
      initialAmount={initialValues?.amount ?? ''}
      onAmountChange={(amount) => setValue('amount', amount, { shouldValidate: isSubmitted })}
      amountError={errors.amount?.message}
      date={date}
      onDateChange={(date) => setValue('date', date)}
      categoryIcon={categories?.find(({ id }) => id === categoryId)?.icon}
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
