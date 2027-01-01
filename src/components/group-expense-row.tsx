import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import type { GroupExpense } from '@/hooks/use-group-expenses';
import type { Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { describeExpense } from '@/utils/merchant';

type Props = {
  expense: GroupExpense;
  group: Group;
  /** The signed-in user. */
  userId: string | undefined;
  /** Turn off in lists of a single merchant. */
  showMerchant?: boolean;
};

/** A group expense: who paid, and the user's share. Opens the expense. */
export function GroupExpenseRow({ expense, group, userId, showMerchant = true }: Props) {
  const theme = useTheme();
  const router = useRouter();
  // Larger text needs more room beside the amounts.
  const lines = useWindowDimensions().fontScale > 1.2 ? 2 : 1;
  const { id, category, amount, paid_by, shares } = expense;
  const { name, note } = describeExpense(expense, showMerchant);
  const myMemberId = group.members.find((member) => member.user_id === userId)?.id;
  const myShare = shares.find((share) => share.member_id === myMemberId);
  const payer =
    paid_by === myMemberId
      ? 'You'
      : (group.members.find((member) => member.id === paid_by)?.display_name ?? 'Someone');
  const muted = [styles.small, { color: theme.textSecondary }];

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => router.push(`/group/${group.id}/expense/${id}`)}
      accessibilityRole="button"
    >
      <CategoryIcon name={category.icon} size={38} />
      <View style={styles.text}>
        <ThemedText style={styles.title} numberOfLines={lines}>
          {name}
        </ThemedText>
        <ThemedText style={muted} numberOfLines={lines}>
          {payer} paid{note ? ` · ${note}` : ''}
        </ThemedText>
      </View>
      <View style={styles.amounts}>
        <ThemedText style={styles.amount}>{formatCurrency(amount)}</ThemedText>
        <ThemedText style={[muted, styles.share]}>
          {myShare ? `Your share ${formatCurrency(myShare.amount)}` : 'Not your share'}
        </ThemedText>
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
    maxWidth: '45%',
    alignItems: 'flex-end',
  },
  share: {
    textAlign: 'right',
  },
  amount: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
});
