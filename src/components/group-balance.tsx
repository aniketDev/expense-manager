import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

type Props = {
  balance: number;
  /** Puts the amount above its label, to line up with other rows of amounts. */
  isAmountFirst?: boolean;
};

/** What the signed-in user owes a group, or is owed by it when `balance` is positive. */
export function GroupBalance({ balance, isAmountFirst = false }: Props) {
  const theme = useTheme();

  if (balance === 0) {
    return (
      <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Settled up</ThemedText>
    );
  }
  return (
    <View style={[styles.amounts, isAmountFirst && styles.amountFirst]}>
      <ThemedText style={[styles.label, { color: theme.textSecondary }]}>
        {balance > 0 ? 'You’re owed' : 'You owe'}
      </ThemedText>
      <ThemedText style={[styles.amount, { color: balance > 0 ? theme.accent : theme.error }]}>
        {formatCurrency(Math.abs(balance))}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  amounts: {
    alignItems: 'flex-end',
  },
  amountFirst: {
    flexDirection: 'column-reverse',
  },
  label: {
    fontSize: 14,
    lineHeight: 19,
  },
  amount: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
});
