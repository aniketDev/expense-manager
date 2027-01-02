import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/data/personal/types';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { describeExpense } from '@/utils/merchant';

export type RecentExpense = Pick<Expense, 'id' | 'amount' | 'title' | 'merchant' | 'category'>;

type Props<T> = { expenses: T[]; onChoose: (expense: T) => void };

/** Recent expenses, to fill in a new one with a tap. Shows nothing without any. */
export function RepeatRow<T extends RecentExpense>({ expenses, onChoose }: Props<T>) {
  const theme = useTheme();

  if (expenses.length === 0) return null;

  return (
    <View style={styles.row}>
      <ThemedText style={{ color: theme.textSecondary }}>Repeat</ThemedText>
      <ScrollView
        horizontal
        style={styles.scroller}
        contentContainerStyle={styles.chips}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {expenses.map((expense) => (
          <TouchableOpacity
            key={expense.id}
            style={[
              styles.chip,
              { backgroundColor: theme.backgroundCard, borderColor: theme.border },
            ]}
            onPress={() => onChoose(expense)}
            accessibilityRole="button"
            accessibilityLabel={`Repeat ${describeExpense(expense).name}, ${formatCurrency(expense.amount)}`}
            accessibilityHint="Fills in the form with the same details"
          >
            <CategoryIcon name={expense.category.icon} size={24} />
            <ThemedText style={[styles.text, styles.note]} numberOfLines={1}>
              {describeExpense(expense).name}
            </ThemedText>
            <ThemedText style={[styles.text, { color: theme.textSecondary }]}>
              {formatCurrency(expense.amount)}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  scroller: {
    flex: 1,
    // To the edge of the form, which has a padding of 20.
    marginRight: -20,
  },
  chips: {
    gap: 8,
    paddingRight: 20,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    maxWidth: 240,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 99,
    borderWidth: 1,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
  },
  note: {
    flexShrink: 1,
  },
});
