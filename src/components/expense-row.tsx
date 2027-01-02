import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { describeExpense } from '@/utils/merchant';

type Props = {
  expense: Expense;
  /** Shows the day under the title, for lists that are not grouped by day. */
  showDay?: boolean;
  /** Where it belongs, in a list that also has group expenses. */
  place?: string;
  /** Turn off in lists of a single category. */
  showCategory?: boolean;
  /** Turn off in lists of a single merchant. */
  showMerchant?: boolean;
};

export function ExpenseRow({
  expense,
  showDay = false,
  place,
  showCategory = true,
  showMerchant = true,
}: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { id, amount, category, expense_date } = expense;
  const { name, note } = describeExpense(expense, showMerchant);
  const ownDetail = showDay
    ? formatDayLabel(expense_date)
    : (note ?? (showCategory && name !== category.name ? category.name : null));
  const detail = [place, ownDetail].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity
      onPress={() => router.push(`/personal/expense/${id}`)}
      accessibilityRole="button"
      accessibilityHint="Edit or delete this expense"
      style={styles.row}
    >
      <CategoryIcon name={category.icon} size={38} />
      <View style={styles.info}>
        <ThemedText style={styles.title} numberOfLines={1}>
          {name}
        </ThemedText>
        {!!detail && (
          <ThemedText style={[styles.detail, { color: theme.textSecondary }]} numberOfLines={1}>
            {detail}
          </ThemedText>
        )}
      </View>
      <ThemedText style={styles.amount}>{formatCurrency(amount)}</ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 62,
    paddingVertical: 8,
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
  },
  detail: {
    fontSize: 14,
    lineHeight: 19,
  },
  amount: {
    fontSize: 17,
    fontWeight: '600',
  },
});
