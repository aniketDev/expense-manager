import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseForm, type ExpenseFields } from '@/components/expense-form';
import { ThemedText } from '@/components/themed-text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { parseDateString } from '@/utils/date';
import { supabase } from '@/utils/supabase';

export default function EditPersonalExpense() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const [expense, setExpense] = useState<ExpenseFields | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('expenses')
      .select('amount, category_id, description, expense_date')
      .eq('id', id)
      .maybeSingle();

    if (data) setExpense(data);
    setError(error?.message ?? (data ? null : 'This expense no longer exists.'));
  }, [id]);

  useLoadOnFocus(load);

  async function deleteExpense() {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) {
      Alert.alert('Could not delete expense', error.message);
      return;
    }
    router.back();
  }

  function confirmDelete() {
    Alert.alert('Delete this expense?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: deleteExpense },
    ]);
  }

  if (!expense) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <ScreenHeader title="Edit Expense" backIcon="close" />
        <View style={styles.message}>
          {error ? (
            <>
              <ThemedText style={styles.messageText}>{error}</ThemedText>
              <TouchableOpacity onPress={load} accessibilityRole="button">
                <ThemedText style={[styles.retry, { color: theme.secondary }]}>
                  Try again
                </ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            <ActivityIndicator color={theme.primary} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <ExpenseForm
      title="Edit Expense"
      submitLabel="Save Changes"
      initialValues={{
        // Whole amounts stay short: 250, but 99.50.
        amount: expense.amount.toFixed(Number.isInteger(expense.amount) ? 0 : 2),
        categoryId: expense.category_id,
        description: expense.description ?? '',
        date: parseDateString(expense.expense_date!),
      }}
      // `single()` reports an error if the expense was deleted in the meantime.
      onSave={(fields) =>
        supabase.from('expenses').update(fields).eq('id', id).select('id').single()
      }
      onDelete={confirmDelete}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  messageText: {
    textAlign: 'center',
  },
  retry: {
    fontWeight: '700',
  },
});
