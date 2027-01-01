import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { describeExpense } from '@/utils/merchant';

const SHOWN = 6;

/**
 * Recent personal expenses, to fill in a new one with a tap. Shows nothing without any: it is
 * only a shortcut, so errors aren't shown either.
 */
export function RepeatRow({ onChoose }: { onChoose: (expense: Expense) => void }) {
  const theme = useTheme();
  const store = usePersonalStore();
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const load = useCallback(async () => {
    const { data } = await store.recentExpenses(SHOWN);
    if (data) setExpenses(data);
  }, [store]);
  useLoadOnFocus(load);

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
            accessibilityHint="Fills in the amount, merchant, note and category"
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
