import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmountBand } from '@/components/amount-band';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { Fonts, type Theme } from '@/constants/theme';
import type { GroupExpense } from '@/hooks/use-group-expenses';
import type { Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const SPLIT_TITLES: Record<string, string> = {
  equal: 'Split equally',
  exact: 'Split by exact amounts',
  percent: 'Split by percentages',
};

type Props = { expense: GroupExpense; group: Group; userId: string };

/** A group expense for the people who can't change it: what it was, who paid and how it is split. */
export function GroupExpenseDetails({ expense, group, userId }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const insets = useSafeAreaInsets();
  const { title, merchant, category, amount, paid_by, expense_date, split_type, shares } = expense;

  const nameOf = (memberId: string) => {
    const member = group.members.find(({ id }) => id === memberId);
    return member?.user_id === userId ? 'You' : (member?.display_name ?? 'Someone');
  };
  const avatarOf = (memberId: string, size: number) => {
    const member = group.members.find(({ id }) => id === memberId);
    return (
      <Avatar
        name={member?.display_name ?? 'Someone'}
        size={size}
        isYou={member?.user_id === userId}
      />
    );
  };

  // The person who added it may have left the group.
  const editors = [
    ...new Set(
      [expense.created_by, group.created_by].map(
        (id) => group.members.find(({ user_id }) => user_id === id)?.display_name,
      ),
    ),
  ].filter(Boolean);

  const rows = [
    ...(merchant ? [{ label: 'Merchant', value: merchant }] : []),
    ...(title ? [{ label: 'Note', value: title }] : []),
    { label: 'Category', value: category.name },
    { label: 'Paid by', value: nameOf(paid_by), avatar: avatarOf(paid_by, 26) },
    { label: 'Date', value: formatDayLabel(expense_date) },
    { label: 'Group', value: group.name },
  ];
  // Members are sorted with the user first.
  const order = group.members.map(({ id }) => id);
  const sorted = [...shares].sort(
    (a, b) => order.indexOf(a.member_id) - order.indexOf(b.member_id),
  );

  return (
    <View style={styles.screen}>
      <AmountBand title="Expense" categoryIcon={category.icon}>
        <ThemedText
          style={styles.amount}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
          accessibilityLabel={`Amount, ${formatCurrency(amount)}`}
        >
          {formatCurrency(amount)}
        </ThemedText>
      </AmountBand>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View>
          {rows.map(({ label, value, avatar }) => (
            <View key={label} style={styles.row} accessible>
              <ThemedText style={styles.label}>{label}</ThemedText>
              <View style={styles.value}>
                {avatar}
                <ThemedText style={styles.valueText}>{value}</ThemedText>
              </View>
            </View>
          ))}
        </View>

        <ThemedText style={styles.heading} accessibilityRole="header">
          {SPLIT_TITLES[split_type] ?? 'Split'}
        </ThemedText>
        <View style={styles.card}>
          {sorted.map(({ id, member_id, amount: share, percent }) => (
            <View key={id} style={styles.share} accessible>
              {avatarOf(member_id, 34)}
              <ThemedText style={styles.name} numberOfLines={1}>
                {nameOf(member_id)}
              </ThemedText>
              {split_type === 'percent' && percent !== null && (
                <ThemedText style={styles.label}>{percent}%</ThemedText>
              )}
              <ThemedText style={styles.shareAmount}>{formatCurrency(share)}</ThemedText>
            </View>
          ))}
        </View>

        {editors.length > 0 && (
          <ThemedText style={styles.note}>
            Only {editors.join(' or ')} can change or delete this expense.
          </ThemedText>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    amount: {
      paddingLeft: 24,
      // Leaves the right side to the category's icon.
      paddingRight: 124,
      paddingTop: 28,
      fontFamily: Fonts.heading,
      fontSize: 64,
      lineHeight: 80,
      fontWeight: '700',
      color: theme.onHero,
    },
    content: {
      paddingHorizontal: 20,
      gap: 14,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      minHeight: 48,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.surfaceContainerHigh,
    },
    label: {
      fontSize: 16,
      color: theme.textSecondary,
    },
    value: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    valueText: {
      flexShrink: 1,
      fontSize: 17,
      lineHeight: 23,
      textAlign: 'right',
    },
    heading: {
      marginTop: 8,
      fontFamily: Fonts.heading,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600',
    },
    card: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    share: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
    },
    name: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
    },
    shareAmount: {
      fontSize: 16,
      fontWeight: '700',
    },
    note: {
      fontSize: 15,
      lineHeight: 21,
      textAlign: 'center',
      color: theme.textSecondary,
    },
  });
