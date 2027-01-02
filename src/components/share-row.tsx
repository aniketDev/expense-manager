import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import type { MyShare } from '@/utils/group-shares';
import { describeExpense } from '@/utils/merchant';

/** The user's share of a group expense, among everything they spent. Opens the expense. */
export function ShareRow({ share }: { share: MyShare }) {
  const theme = useTheme();
  const router = useRouter();
  const { id, amount, fullAmount, category, group, payer } = share;
  const { name } = describeExpense(share);
  const muted = [styles.small, { color: theme.textSecondary }];

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => router.push(`/group/${group.id}/expense/${id}`)}
      accessibilityRole="button"
    >
      <CategoryIcon name={category.icon} size={38} />
      <View style={styles.text}>
        <ThemedText style={styles.title} numberOfLines={1}>
          {name}
        </ThemedText>
        <ThemedText style={muted} numberOfLines={1}>
          {group.name} · {name === category.name ? `${payer} paid` : category.name}
        </ThemedText>
      </View>
      <View style={styles.amounts}>
        <ThemedText style={styles.amount}>{formatCurrency(amount)}</ThemedText>
        {amount !== fullAmount && (
          <ThemedText style={muted}>of {formatCurrency(fullAmount)}</ThemedText>
        )}
      </View>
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
  text: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
  },
  small: {
    fontSize: 14,
    lineHeight: 19,
  },
  amounts: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
});
