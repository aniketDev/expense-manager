import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

/** What the signed-in user owes a group, or is owed by it when `balance` is positive. */
export function GroupBalance({ balance }: { balance: number }) {
  const theme = useTheme();

  if (balance === 0) {
    return (
      <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Settled up</ThemedText>
    );
  }
  return (
    <View style={styles.amounts}>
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
