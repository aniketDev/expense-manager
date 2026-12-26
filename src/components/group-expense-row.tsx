import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import type { GroupExpense } from '@/hooks/use-group-expenses';
import type { Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

type Props = {
  expense: GroupExpense;
  group: Group;
  /** The signed-in user. */
  userId: string | undefined;
  /** Leaves out the category and the day, for lists that already say them. */
  isBrief?: boolean;
};

/** A group expense: who paid, and the user's share. Opens it for the people who may edit it. */
export function GroupExpenseRow({ expense, group, userId, isBrief = false }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { id, title, category, amount, paid_by, expense_date, created_by, shares } = expense;
  const canEdit = group.created_by === userId || created_by === userId;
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
      disabled={!canEdit}
      onPress={() => router.push(`/group/${group.id}/expense/${id}`)}
      accessibilityRole={canEdit ? 'button' : undefined}
      accessibilityHint={canEdit ? 'Edit or delete this expense' : undefined}
    >
      <CategoryIcon name={category.icon} size={38} />
      <View style={styles.text}>
        <ThemedText style={styles.title} numberOfLines={1}>
          {title || category.name}
        </ThemedText>
        <ThemedText style={muted} numberOfLines={1}>
          {title && !isBrief ? `${category.name} · ` : ''}
          {payer} paid{isBrief ? '' : ` · ${formatDayLabel(expense_date)}`}
        </ThemedText>
      </View>
      <View style={styles.amounts}>
        <ThemedText style={styles.amount}>{formatCurrency(amount)}</ThemedText>
        <ThemedText style={muted}>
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
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
});
