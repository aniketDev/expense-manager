import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

type Props = Pick<ReturnType<typeof useMonthlyExpenses>, 'expenses' | 'total' | 'error'> & {
  title?: string;
  /** Makes the summary open the Personal screen. */
  linkToPersonal?: boolean;
};

/** A month's personal spending, with a button to add an expense. */
export function PersonalSummaryCard({
  title = 'Spent this month',
  expenses,
  total,
  error,
  linkToPersonal = false,
}: Props) {
  const theme = useTheme();
  const router = useRouter();

  const count = expenses?.length ?? 0;
  const detail = expenses
    ? `${count} ${count === 1 ? 'expense' : 'expenses'}`
    : error
      ? 'Could not load your expenses'
      : 'Loading…';

  return (
    <View style={[styles.card, { backgroundColor: theme.primary, shadowColor: theme.shadow }]}>
      <TouchableOpacity
        style={styles.summary}
        onPress={() => router.push('/personal')}
        disabled={!linkToPersonal}
        accessibilityRole={linkToPersonal ? 'button' : undefined}
        accessibilityHint={linkToPersonal ? 'Opens your personal expenses' : undefined}
      >
        <View style={styles.info}>
          <ThemedText style={[styles.label, { color: theme.onPrimary }]}>{title}</ThemedText>
          <ThemedText
            style={[styles.amount, { color: theme.onPrimary }]}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {expenses ? formatCurrency(total) : '—'}
          </ThemedText>
          <ThemedText style={[styles.label, { color: theme.onPrimary }]}>{detail}</ThemedText>
        </View>
        {linkToPersonal && <MaterialIcons name="chevron-right" size={28} color={theme.onPrimary} />}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: theme.onPrimary }]}
        onPress={() => router.push('/personal/add-expense')}
        accessibilityRole="button"
      >
        <MaterialIcons name="add" size={20} color={theme.primary} />
        <ThemedText style={[styles.addButtonText, { color: theme.primary }]}>
          Add Expense
        </ThemedText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 24,
    gap: 20,
    borderRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: 14,
    opacity: 0.8,
  },
  amount: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '700',
    letterSpacing: -1,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
