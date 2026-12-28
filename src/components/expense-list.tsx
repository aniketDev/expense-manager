import { SectionList, StyleSheet, View, type SectionListProps } from 'react-native';

import { ExpenseRow } from '@/components/expense-row';
import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { fromPaise, toPaise } from '@/utils/split';

type Section<T> = { day: string; data: T[] };

type Props = Omit<SectionListProps<Expense, Section<Expense>>, 'sections' | 'renderItem'> & {
  /** Sorted by date. */
  expenses: Expense[];
  /** Adds up days with several expenses. Only for lists that hold every expense of a day. */
  showDayTotals?: boolean;
};

/** Splits expenses, sorted by date, into days. */
export function groupByDay<T extends { expense_date: string }>(expenses: T[]) {
  const sections: Section<T>[] = [];
  for (const expense of expenses) {
    const current = sections.at(-1);
    if (current?.day === expense.expense_date) current.data.push(expense);
    else sections.push({ day: expense.expense_date, data: [expense] });
  }
  return sections;
}

/** Expenses grouped under day headings. Takes any other `SectionList` prop. */
export function ExpenseList({ expenses, showDayTotals = false, ...props }: Props) {
  const theme = useTheme();

  return (
    <SectionList
      sections={groupByDay(expenses)}
      keyExtractor={(expense) => expense.id}
      renderItem={({ item }) => <ExpenseRow expense={item} />}
      renderSectionHeader={({ section }) => (
        <View style={styles.day}>
          <ThemedText style={[styles.dayText, { color: theme.textSecondary }]}>
            {formatDayLabel(section.day)}
          </ThemedText>
          {showDayTotals && section.data.length > 1 && (
            <ThemedText style={[styles.dayText, { color: theme.textSecondary }]}>
              {formatCurrency(
                fromPaise(section.data.reduce((sum, { amount }) => sum + toPaise(amount), 0)),
              )}
            </ThemedText>
          )}
        </View>
      )}
      ItemSeparatorComponent={() => (
        <View style={[styles.separator, { backgroundColor: theme.surfaceContainerHigh }]} />
      )}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  day: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 4,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
  },
  separator: {
    height: 1,
  },
});
