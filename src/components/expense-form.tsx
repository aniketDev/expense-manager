import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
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
import { DateField } from '@/components/ui/DateField';
import { FormInput } from '@/components/ui/FormInput';
import type { Theme } from '@/constants/theme';
import { useCategories } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';
import type { TablesInsert } from '@/types/database.types';
import { amountSchema, parseAmount } from '@/utils/amount';
import { toDateString } from '@/utils/date';

const expenseSchema = z.object({
  amount: amountSchema,
  categoryId: z.string().min(1, 'Choose a category'),
  title: z.string().trim().max(100, 'Keep it under 100 characters'),
  date: z.date(),
});

type FormValues = z.infer<typeof expenseSchema>;

/** The columns of an expense that the form edits. `description` is left alone. */
export type ExpenseFields = Pick<
  TablesInsert<'expenses'>,
  'amount' | 'category_id' | 'title' | 'expense_date'
>;

type Props = {
  title: string;
  submitLabel: string;
  /** Existing values when editing. Only read on the first render. */
  initialValues?: FormValues;
  onSave: (fields: ExpenseFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
};

/** Full-screen form for adding or editing an expense. Closes itself after saving. */
export function ExpenseForm({ title, submitLabel, initialValues, onSave, onDelete }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { categories, error: categoriesError, reload } = useCategories();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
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

  return (
    <FormScreen
      title={title}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={onDelete}
    >
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState: { error } }) => (
          <View style={styles.amountSection}>
            <ThemedText style={styles.label}>Amount</ThemedText>
            <View style={styles.amountRow}>
              <ThemedText style={styles.currency}>₹</ThemedText>
              <TextInput
                ref={field.ref}
                style={styles.amountInput}
                accessibilityLabel="Amount"
                placeholder="0.00"
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                maxLength={13}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                autoFocus={!initialValues}
              />
            </View>
            {error && <ThemedText style={styles.error}>{error.message}</ThemedText>}
          </View>
        )}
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
              <TouchableOpacity onPress={reload} accessibilityRole="button">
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
        placeholder="e.g. Lunch with team"
        maxLength={100}
      />
    </FormScreen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    amountSection: {
      alignItems: 'center',
      gap: 8,
    },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    currency: {
      fontSize: 36,
      lineHeight: 44,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    amountInput: {
      minWidth: 100,
      fontSize: 48,
      fontWeight: '700',
      color: theme.text,
    },
    section: {
      gap: 12,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    error: {
      fontSize: 12,
      color: theme.error,
    },
  });
