import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Fonts } from '@/constants/theme';
import type { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget } from '@/utils/budget';
import { formatCurrency } from '@/utils/format';

type Props = Pick<ReturnType<typeof useMonthlyExpenses>, 'expenses' | 'total' | 'error'> & {
  title: string;
  /** The month's overall budget, if there is one. */
  budget: number | undefined;
};

/** A month's personal spending, and how it compares with the budget. */
export function PersonalSummaryCard({ title, expenses, total, error, budget }: Props) {
  const theme = useTheme();
  const color = { color: theme.onHero };

  const count = expenses?.length ?? 0;
  const detail = expenses
    ? `${count} ${count === 1 ? 'expense' : 'expenses'}`
    : error
      ? 'Could not load your expenses'
      : 'Loading…';

  return (
    <View style={[styles.card, { backgroundColor: theme.hero }]}>
      <ThemedText style={[styles.label, color]}>{title}</ThemedText>
      <ThemedText style={[styles.amount, color]} adjustsFontSizeToFit numberOfLines={1}>
        {expenses ? formatCurrency(total) : '—'}
      </ThemedText>
      {expenses && budget !== undefined && (
        <View style={styles.bar}>
          <ProgressBar
            percent={(total / budget) * 100}
            height={10}
            color={theme.heroBar}
            trackColor={theme.progressBackground}
          />
        </View>
      )}
      <View style={styles.details}>
        <ThemedText style={[styles.label, color]}>{detail}</ThemedText>
        {expenses && budget !== undefined && (
          <ThemedText style={[styles.label, color]}>
            {describeBudget(total, budget)} {total > budget ? '' : 'of '}
            {formatCurrency(budget)}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 26,
  },
  label: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  bar: {
    marginTop: 2,
    marginBottom: 8,
  },
  details: {
    flexDirection: 'row',
    // The budget goes on its own line when both don't fit.
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  amount: {
    fontFamily: Fonts.heading,
    fontSize: 38,
    lineHeight: 50,
    fontWeight: '700',
  },
});
