import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { CategoryPicker } from '@/components/category-picker';
import { ThemedText } from '@/components/themed-text';
import { DateField } from '@/components/ui/DateField';
import { FormInput } from '@/components/ui/FormInput';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useCategories } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';
import { toDateString } from '@/utils/date';
import { supabase } from '@/utils/supabase';

/** Some keyboards type a comma as the decimal separator. */
const parseAmount = (value: string) => Number(value.replace(',', '.'));

const expenseSchema = z.object({
  // The column is numeric(12,2): up to 10 digits before the decimal point.
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,10}([.,]\d{0,2})?$/, 'Enter an amount, such as 250 or 99.50')
    .refine((value) => parseAmount(value) > 0, 'Amount must be more than 0'),
  categoryId: z.string().min(1, 'Choose a category'),
  description: z.string().trim().max(200, 'Keep it under 200 characters'),
  date: z.date(),
});

export default function AddPersonalExpense() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const { categories, error: categoriesError, reload } = useCategories();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: { amount: '', categoryId: '', description: '', date: new Date() },
  });

  const onSubmit = handleSubmit(async ({ amount, categoryId, description, date }) => {
    if (!session) return;

    const { error } = await supabase.from('expenses').insert({
      user_id: session.user.id,
      category_id: categoryId,
      amount: parseAmount(amount),
      description: description || null,
      expense_date: toDateString(date),
    });

    if (error) {
      Alert.alert('Could not save expense', error.message);
      return;
    }
    router.back();
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScreenHeader title="Add Expense" backIcon="close" />

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
                    autoFocus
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

          <FormInput
            control={control}
            name="description"
            label="Description (optional)"
            icon="notes"
            placeholder="e.g. Lunch with team"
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
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            activeOpacity={0.8}
            onPress={() => onSubmit()}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel="Save Expense"
          >
            {isSubmitting ? (
              <ActivityIndicator color={theme.onPrimary} />
            ) : (
              <ThemedText style={styles.saveButtonText}>Save Expense</ThemedText>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    keyboardView: {
      flex: 1,
    },
    content: {
      padding: 24,
      gap: 28,
    },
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
    footer: {
      paddingHorizontal: 24,
      paddingVertical: 12,
    },
    saveButton: {
      height: 56,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.primary,
    },
    saveButtonText: {
      fontSize: 17,
      fontWeight: '700',
      color: theme.onPrimary,
    },
  });
