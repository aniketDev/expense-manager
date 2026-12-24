import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { LinkRow } from '@/components/ui/LinkRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Theme } from '@/constants/theme';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useGroupActivity } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { budgetLabel, formatMemberCount } from '@/utils/group';
import { groupSpent, spentByCategory, spentLabel } from '@/utils/group-spending';
import { computeBalances, fromPaise, simplifyDebts } from '@/utils/split';
import { supabase } from '@/utils/supabase';

/** How many members the group screen lists before "See all". */
const MEMBERS_SHOWN = 4;

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const styles = createStyles(theme);
  const { group, error, reload, userId, isOwner } = useGroup(id);
  const { activity, error: activityError, reload: reloadActivity } = useGroupActivity(id);
  const { categories, reload: reloadCategories } = useGroupCategories(id);

  // Other members' changes show up without leaving the screen.
  useLiveReload(
    `group:${id}`,
    [
      { table: 'groups', filter: `id=eq.${id}` },
      ...(
        ['group_members', 'group_categories', 'group_expenses', 'group_settlements'] as const
      ).map((table) => ({ table, filter: `group_id=eq.${id}` })),
    ],
    () => {
      reload();
      reloadActivity();
      reloadCategories();
    },
  );

  if (!group) {
    return <ModalLoadState title="Group" error={error} onRetry={reload} backIcon="arrow-back" />;
  }

  const openMembers = () => router.push(`/group/${id}/members`);

  function confirmLeave() {
    Alert.alert(
      `Leave ${group!.name}?`,
      'The group disappears for you. Your expenses, shares and balance stay in it under your name, so its totals don’t change.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.rpc('leave_group', { p_group_id: id });
            if (error) Alert.alert('Could not leave the group', error.message);
            else router.back();
          },
        },
      ],
    );
  }
  const addExpense = () => router.push(`/group/${id}/add-expense`);
  const myMemberId = group.members.find((member) => member.user_id === userId)?.id;
  const nameOf = (memberId: string) =>
    memberId === myMemberId
      ? 'You'
      : (group.members.find((member) => member.id === memberId)?.display_name ?? 'Someone');

  const spent = activity ? groupSpent(group.budget_period, activity.expenses) : null;
  const balances = activity ? computeBalances(activity.expenses, activity.settlements) : null;
  const myBalance = myMemberId && balances ? (balances.get(myMemberId) ?? 0) : 0;
  const debts = balances ? simplifyDebts(balances) : [];

  function settle(from: string, to: string, paise: number) {
    router.push({
      pathname: '/group/[id]/settle',
      params: { id, from, to, amount: fromPaise(paise).toFixed(2) },
    });
  }

  function confirmDeletePayment(paymentId: string, description: string) {
    Alert.alert('Delete this payment?', `${description}. The balances change back.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('group_settlements').delete().eq('id', paymentId);
          if (error) Alert.alert('Could not delete payment', error.message);
          reloadActivity();
        },
      },
    ]);
  }

  const describePayment = (from: string, to: string, amount: number) =>
    `${nameOf(from)} paid ${to === myMemberId ? 'you' : nameOf(to)} ${formatCurrency(amount)}`;
  const byCategory = activity ? spentByCategory(group.budget_period, activity.expenses) : null;
  // Categories with spending or a budget, biggest spending first.
  const categoryRows =
    categories && byCategory
      ? categories
          .map((category) => ({ ...category, spent: byCategory.get(category.id) ?? 0 }))
          .filter(({ spent, budget_amount }) => spent > 0 || budget_amount)
          .sort((a, b) => b.spent - a.spent)
      : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={group.name}
        rightIcon={isOwner ? 'edit' : undefined}
        rightLabel="Edit group"
        onRightPress={() => router.push(`/group/${id}/edit`)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {activityError && (
          <TouchableOpacity
            style={styles.errorBox}
            onPress={reloadActivity}
            accessibilityRole="button"
          >
            <ThemedText style={styles.errorText}>
              Could not load expenses. {activityError} Tap to try again.
            </ThemedText>
          </TouchableOpacity>
        )}

        <View style={styles.budgetCard}>
          <ThemedText style={styles.budgetLabel}>{spentLabel(group.budget_period)}</ThemedText>
          <ThemedText style={styles.budgetAmount}>
            {spent === null ? '—' : formatCurrency(spent)}
          </ThemedText>
          {group.budget_amount ? (
            <View style={styles.budgetProgress}>
              <ProgressBar
                percent={spent === null ? 0 : (spent / group.budget_amount) * 100}
                color={
                  spent !== null && spent > group.budget_amount
                    ? theme.errorContainer
                    : theme.progressFill
                }
                trackColor={theme.progressBackground}
              />
              <ThemedText style={styles.budgetLabel}>
                {budgetLabel(group.budget_period)} {formatCurrency(group.budget_amount, 0)}
                {spent !== null &&
                  (spent > group.budget_amount
                    ? ` · ${formatCurrency(spent - group.budget_amount)} over`
                    : ` · ${formatCurrency(group.budget_amount - spent)} left`)}
              </ThemedText>
            </View>
          ) : (
            isOwner && (
              <TouchableOpacity
                onPress={() => router.push(`/group/${id}/edit`)}
                accessibilityRole="button"
              >
                <ThemedText style={styles.budgetAction}>Set a budget</ThemedText>
              </TouchableOpacity>
            )
          )}
          <TouchableOpacity
            style={styles.addButton}
            onPress={addExpense}
            accessibilityRole="button"
          >
            <MaterialIcons name="add" size={20} color={theme.primary} />
            <ThemedText style={styles.addButtonText}>Add Expense</ThemedText>
          </TouchableOpacity>
        </View>

        {balances && (
          <View style={styles.card}>
            <ThemedText style={styles.balanceHeadline}>
              {myBalance > 0
                ? `You are owed ${formatCurrency(fromPaise(myBalance))}`
                : myBalance < 0
                  ? `You owe ${formatCurrency(fromPaise(-myBalance))}`
                  : 'You are settled up'}
            </ThemedText>
            {debts.length === 0 ? (
              <ThemedText style={styles.muted}>Nobody owes anything.</ThemedText>
            ) : (
              debts.map(({ from, to, paise }) => (
                <View key={`${from}-${to}`} style={styles.debtRow}>
                  <ThemedText style={styles.debtText} numberOfLines={2}>
                    {from === myMemberId
                      ? `You owe ${nameOf(to)}`
                      : `${nameOf(from)} ${to === myMemberId ? 'owes you' : `owes ${nameOf(to)}`}`}
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.debtAmount,
                      from === myMemberId && styles.owing,
                      to === myMemberId && styles.owed,
                    ]}
                  >
                    {formatCurrency(fromPaise(paise))}
                  </ThemedText>
                  <TouchableOpacity
                    style={styles.settleButton}
                    onPress={() => settle(from, to, paise)}
                    accessibilityRole="button"
                    accessibilityLabel={`Record a payment from ${nameOf(from)} to ${nameOf(to)}`}
                  >
                    <ThemedText style={styles.settleText}>Settle</ThemedText>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>By category</ThemedText>
          <TouchableOpacity
            onPress={() => router.push(`/group/${id}/categories`)}
            accessibilityRole="button"
            hitSlop={12}
          >
            <ThemedText style={styles.sectionAction}>Categories & budgets</ThemedText>
          </TouchableOpacity>
        </View>
        {categoryRows && (
          <View style={styles.card}>
            {categoryRows.length === 0 ? (
              <ThemedText style={styles.muted}>
                Nothing spent {group.budget_period === 'monthly' ? 'this month' : 'yet'}, and no
                category budgets set.
              </ThemedText>
            ) : (
              categoryRows.map(({ id: categoryId, name, icon, color, spent, budget_amount }) => {
                const isOver = !!budget_amount && spent > budget_amount;
                return (
                  <View key={categoryId} style={styles.categoryRow}>
                    <View style={[styles.categoryIcon, { backgroundColor: color + '33' }]}>
                      <MaterialIcons name={getCategoryIcon(icon)} size={20} color={theme.text} />
                    </View>
                    <View style={styles.categoryDetails}>
                      <View style={styles.categoryLine}>
                        <ThemedText style={styles.categoryName} numberOfLines={1}>
                          {name}
                        </ThemedText>
                        <ThemedText style={styles.categoryAmount}>
                          {formatCurrency(spent)}
                          {budget_amount ? (
                            <ThemedText style={[styles.small, styles.muted]}>
                              {' '}
                              / {formatCurrency(budget_amount, 0)}
                            </ThemedText>
                          ) : null}
                        </ThemedText>
                      </View>
                      {budget_amount ? (
                        <ProgressBar
                          percent={(spent / budget_amount) * 100}
                          color={isOver ? theme.error : theme.progressFillGroup}
                          trackColor={theme.progressBackgroundGroup}
                        />
                      ) : null}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        <LinkRow
          icon="insights"
          label="Insights"
          onPress={() => router.push(`/group/${id}/insights`)}
        />

        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Expenses</ThemedText>
          <TouchableOpacity onPress={addExpense} accessibilityRole="button" hitSlop={12}>
            <ThemedText style={styles.sectionAction}>Add</ThemedText>
          </TouchableOpacity>
        </View>
        {!activity ? null : activity.expenses.length === 0 ? (
          <View style={[styles.card, styles.empty]}>
            <MaterialIcons name="receipt-long" size={32} color={theme.textSecondary} />
            <ThemedText style={styles.muted}>No group expenses yet.</ThemedText>
          </View>
        ) : (
          <View style={styles.card}>
            {activity.expenses.map((expense) => {
              const canEdit = isOwner || expense.created_by === userId;
              const myShare = expense.shares.find((share) => share.member_id === myMemberId);
              return (
                <TouchableOpacity
                  key={expense.id}
                  style={styles.expenseRow}
                  disabled={!canEdit}
                  onPress={() => router.push(`/group/${id}/expense/${expense.id}`)}
                  accessibilityRole={canEdit ? 'button' : undefined}
                  accessibilityHint={canEdit ? 'Edit or delete this expense' : undefined}
                >
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: expense.category.color + '33' },
                    ]}
                  >
                    <MaterialIcons
                      name={getCategoryIcon(expense.category.icon)}
                      size={20}
                      color={theme.text}
                    />
                  </View>
                  <View style={styles.expenseText}>
                    <ThemedText style={styles.expenseTitle} numberOfLines={1}>
                      {expense.title || expense.category.name}
                    </ThemedText>
                    <ThemedText style={[styles.small, styles.muted]} numberOfLines={1}>
                      {expense.title ? `${expense.category.name} · ` : ''}
                      {nameOf(expense.paid_by)} paid · {formatDayLabel(expense.expense_date)}
                    </ThemedText>
                  </View>
                  <View style={styles.expenseAmounts}>
                    <ThemedText style={styles.expenseAmount}>
                      {formatCurrency(expense.amount)}
                    </ThemedText>
                    <ThemedText style={[styles.small, styles.muted]}>
                      {myShare ? `Your share ${formatCurrency(myShare.amount)}` : 'Not your share'}
                    </ThemedText>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {activity && activity.settlements.length > 0 && (
          <>
            <ThemedText style={styles.sectionTitle}>Payments</ThemedText>
            <View style={styles.card}>
              {activity.settlements.map(
                ({ id: paymentId, from_member, to_member, amount, settled_on, created_by }) => {
                  const canDelete = isOwner || created_by === userId;
                  const description = describePayment(from_member, to_member, amount);
                  return (
                    <TouchableOpacity
                      key={paymentId}
                      style={styles.expenseRow}
                      disabled={!canDelete}
                      onPress={() => confirmDeletePayment(paymentId, description)}
                      accessibilityRole={canDelete ? 'button' : undefined}
                      accessibilityHint={canDelete ? 'Delete this payment' : undefined}
                    >
                      <View style={[styles.categoryIcon, styles.paymentIcon]}>
                        <MaterialIcons name="payments" size={20} color={theme.secondary} />
                      </View>
                      <View style={styles.expenseText}>
                        <ThemedText style={styles.expenseTitle} numberOfLines={2}>
                          {description}
                        </ThemedText>
                        <ThemedText style={[styles.small, styles.muted]}>
                          {formatDayLabel(settled_on)}
                        </ThemedText>
                      </View>
                    </TouchableOpacity>
                  );
                },
              )}
            </View>
          </>
        )}

        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>
            {formatMemberCount(group.members.length)}
          </ThemedText>
          <TouchableOpacity onPress={openMembers} accessibilityRole="button" hitSlop={12}>
            <ThemedText style={styles.sectionAction}>{isOwner ? 'Manage' : 'See all'}</ThemedText>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          {group.members.slice(0, MEMBERS_SHOWN).map((member) => {
            const isYou = member.user_id === userId;
            return (
              <View key={member.id} style={styles.memberRow}>
                <Avatar name={member.display_name} isYou={isYou} />
                <ThemedText style={styles.memberName} numberOfLines={1}>
                  {member.display_name}
                  {isYou && <ThemedText style={styles.muted}> (you)</ThemedText>}
                </ThemedText>
              </View>
            );
          })}
          {group.members.length > MEMBERS_SHOWN && (
            <TouchableOpacity onPress={openMembers} accessibilityRole="button">
              <ThemedText style={styles.sectionAction}>
                and {group.members.length - MEMBERS_SHOWN} more
              </ThemedText>
            </TouchableOpacity>
          )}
        </View>

        {!isOwner && (
          <TouchableOpacity
            style={styles.leave}
            onPress={confirmLeave}
            accessibilityRole="button"
            hitSlop={8}
          >
            <MaterialIcons name="logout" size={20} color={theme.error} />
            <ThemedText style={styles.leaveText}>Leave group</ThemedText>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    leave: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 8,
      paddingVertical: 12,
    },
    leaveText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.error,
    },
    content: {
      padding: 20,
      paddingBottom: 40,
      gap: 16,
    },
    budgetCard: {
      padding: 24,
      gap: 4,
      borderRadius: 24,
      backgroundColor: theme.primaryContainer,
    },
    budgetLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.primaryLight,
    },
    budgetAmount: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: '700',
      color: theme.onPrimary,
    },
    budgetAction: {
      marginTop: 8,
      fontSize: 15,
      fontWeight: '700',
      color: theme.secondaryContainer,
    },
    budgetProgress: {
      marginTop: 12,
      gap: 8,
    },
    addButton: {
      marginTop: 16,
      height: 44,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6,
      borderRadius: 12,
      backgroundColor: theme.backgroundCard,
    },
    addButtonText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.primary,
    },
    balanceHeadline: {
      fontSize: 18,
      fontWeight: '700',
    },
    debtRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    debtText: {
      flex: 1,
      fontSize: 15,
    },
    debtAmount: {
      fontSize: 15,
      fontWeight: '700',
    },
    settleButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 99,
      borderWidth: 1,
      borderColor: theme.secondary,
    },
    settleText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.secondary,
    },
    paymentIcon: {
      backgroundColor: theme.secondaryContainer + '66',
    },
    owing: {
      color: theme.error,
    },
    owed: {
      color: theme.secondary,
    },
    categoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    categoryIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    categoryDetails: {
      flex: 1,
      gap: 6,
    },
    categoryLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    categoryName: {
      flex: 1,
      fontSize: 15,
      fontWeight: '600',
    },
    categoryAmount: {
      fontSize: 15,
      fontWeight: '700',
    },
    expenseRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 48,
    },
    expenseText: {
      flex: 1,
      gap: 2,
    },
    expenseTitle: {
      fontSize: 16,
      fontWeight: '600',
    },
    expenseAmounts: {
      alignItems: 'flex-end',
      gap: 2,
    },
    expenseAmount: {
      fontSize: 16,
      fontWeight: '700',
    },
    small: {
      fontSize: 13,
    },
    errorBox: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: theme.errorContainer,
    },
    errorText: {
      fontSize: 14,
      color: theme.onErrorContainer,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
    },
    sectionAction: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.secondary,
    },
    card: {
      padding: 16,
      gap: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    memberName: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
    },
    muted: {
      color: theme.textSecondary,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: 28,
      gap: 8,
    },
  });
