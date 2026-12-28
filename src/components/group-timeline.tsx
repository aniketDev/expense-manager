import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { GroupExpenseRow } from '@/components/group-expense-row';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import type { Theme } from '@/constants/theme';
import type { GroupExpense, GroupSettlement } from '@/hooks/use-group-expenses';
import type { Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { fromPaise, toPaise } from '@/utils/split';

type Props = {
  /** Both newest first. */
  expenses: GroupExpense[];
  settlements: GroupSettlement[];
  group: Group;
  userId: string | undefined;
  /** Says who paid whom, such as "Meera paid you". */
  describePayment: (payment: GroupSettlement) => string;
  onDeletePayment: (payment: GroupSettlement) => void;
};

/** A group's expenses and payments in one list, by day. */
export function GroupTimeline({
  expenses,
  settlements,
  group,
  userId,
  describePayment,
  onDeletePayment,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);

  const days = new Map<string, { expenses: GroupExpense[]; payments: GroupSettlement[] }>();
  const dayOf = (date: string) => {
    const day = days.get(date) ?? { expenses: [], payments: [] };
    days.set(date, day);
    return day;
  };
  for (const expense of expenses) dayOf(expense.expense_date).expenses.push(expense);
  for (const payment of settlements) dayOf(payment.settled_on).payments.push(payment);
  const sorted = [...days].sort(([a], [b]) => b.localeCompare(a));

  return (
    <View style={styles.days}>
      {sorted.map(([date, day]) => (
        <View key={date}>
          <View style={styles.heading}>
            <ThemedText style={styles.headingText} accessibilityRole="header">
              {formatDayLabel(date)}
            </ThemedText>
            {/* Only what was spent: payments just settle balances. */}
            {day.expenses.length > 1 && (
              <ThemedText style={styles.headingText}>
                {formatCurrency(
                  fromPaise(day.expenses.reduce((sum, { amount }) => sum + toPaise(amount), 0)),
                )}
              </ThemedText>
            )}
          </View>
          {day.expenses.map((expense, index) => (
            <View key={expense.id} style={index > 0 && styles.divider}>
              <GroupExpenseRow expense={expense} group={group} userId={userId} />
            </View>
          ))}
          {day.payments.map((payment, index) => {
            const canDelete = group.created_by === userId || payment.created_by === userId;
            return (
              <TouchableOpacity
                key={payment.id}
                style={[styles.payment, (index > 0 || day.expenses.length > 0) && styles.divider]}
                disabled={!canDelete}
                onPress={() => onDeletePayment(payment)}
                accessibilityRole={canDelete ? 'button' : undefined}
                accessibilityHint={canDelete ? 'Delete this payment' : undefined}
              >
                <View style={styles.icon}>
                  <Icon name="payment" size={20} color={theme.onSecondaryContainer} />
                </View>
                <View style={styles.text}>
                  <ThemedText style={styles.title} numberOfLines={2}>
                    {describePayment(payment)}
                  </ThemedText>
                  <ThemedText style={styles.muted}>Payment</ThemedText>
                </View>
                <ThemedText style={[styles.title, styles.amount]}>
                  {formatCurrency(payment.amount)}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    days: {
      gap: 20,
    },
    heading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    headingText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    divider: {
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    payment: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 62,
      paddingVertical: 8,
    },
    icon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.secondaryContainer,
    },
    text: {
      flex: 1,
    },
    title: {
      fontSize: 17,
      lineHeight: 23,
    },
    amount: {
      fontWeight: '600',
    },
    muted: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
  });
