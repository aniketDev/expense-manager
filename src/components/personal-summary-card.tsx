import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import type { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

type Props = Pick<ReturnType<typeof useMonthlyExpenses>, 'expenses' | 'total' | 'error'> & {
  title: string;
};

/** A month's personal spending. */
export function PersonalSummaryCard({ title, expenses, total, error }: Props) {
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
      <ThemedText style={[styles.label, color]}>{detail}</ThemedText>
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
  amount: {
    fontFamily: Fonts.heading,
    fontSize: 38,
    lineHeight: 50,
    fontWeight: '700',
  },
});
