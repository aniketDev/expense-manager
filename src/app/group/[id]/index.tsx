import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BudgetCard, BudgetProgress } from '@/components/budget-card';
import { CategoryIcon } from '@/components/category-icon';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { AddButton } from '@/components/ui/AddButton';
import { Avatar } from '@/components/ui/Avatar';
import { LinkRow } from '@/components/ui/LinkRow';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Fonts, type Theme } from '@/constants/theme';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useGroupActivity } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { formatMemberCount } from '@/utils/group';
import { groupSpent, spentLabel } from '@/utils/group-spending';
import { computeBalances, fromPaise, simplifyDebts } from '@/utils/split';
import { supabase } from '@/utils/supabase';

/** How many members the group screen lists before "See all". */
const MEMBERS_SHOWN = 4;

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const styles = createStyles(theme);
  const insets = useSafeAreaInsets();
  const { group, error, reload, userId, isOwner } = useGroup(id);
  const { activity, error: activityError, reload: reloadActivity } = useGroupActivity(id);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={group.name}
        rightIcon={isOwner ? 'edit' : undefined}
        rightLabel="Edit group"
        onRightPress={() => router.push(`/group/${id}/edit`)}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 116 }]}
        showsVerticalScrollIndicator={false}
      >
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

        <BudgetCard
          expenses={activity?.expenses ?? null}
          total={spent ?? 0}
          budget={group.budget_amount ?? undefined}
          error={activityError}
          spentLabel={spentLabel(group.budget_period)}
          onPress={isOwner ? () => router.push(`/group/${id}/edit`) : undefined}
          pressHint="Edit the group and its budget"
        >
          {!!group.budget_amount && (
            <BudgetProgress spent={spent ?? 0} budget={group.budget_amount} canChange={isOwner} />
          )}
        </BudgetCard>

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

        <LinkRow
          icon="insights"
          label="Insights"
          onPress={() => router.push(`/group/${id}/insights`)}
        />
        <LinkRow
          icon="category"
          label="Categories & budgets"
          onPress={() => router.push(`/group/${id}/categories`)}
        />

        {!activity ? null : activity.expenses.length === 0 ? (
          <ThemedText style={[styles.muted, styles.empty]}>
            No expenses yet. Tap + to add the first one.
          </ThemedText>
        ) : (
          <View>
            <SectionHeader title="Expenses" />
            {activity.expenses.map((expense) => {
              const canEdit = isOwner || expense.created_by === userId;
              const myShare = expense.shares.find((share) => share.member_id === myMemberId);
              return (
                <TouchableOpacity
                  key={expense.id}
                  style={styles.row}
                  disabled={!canEdit}
                  onPress={() => router.push(`/group/${id}/expense/${expense.id}`)}
                  accessibilityRole={canEdit ? 'button' : undefined}
                  accessibilityHint={canEdit ? 'Edit or delete this expense' : undefined}
                >
                  <CategoryIcon name={expense.category.icon} size={38} />
                  <View style={styles.rowText}>
                    <ThemedText style={styles.rowTitle} numberOfLines={1}>
                      {expense.title || expense.category.name}
                    </ThemedText>
                    <ThemedText style={[styles.small, styles.muted]} numberOfLines={1}>
                      {expense.title ? `${expense.category.name} · ` : ''}
                      {nameOf(expense.paid_by)} paid · {formatDayLabel(expense.expense_date)}
                    </ThemedText>
                  </View>
                  <View style={styles.amounts}>
                    <ThemedText style={styles.amount}>{formatCurrency(expense.amount)}</ThemedText>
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
          <View>
            <SectionHeader title="Payments" />
            {activity.settlements.map(
              ({ id: paymentId, from_member, to_member, amount, settled_on, created_by }) => {
                const canDelete = isOwner || created_by === userId;
                const description = describePayment(from_member, to_member, amount);
                return (
                  <TouchableOpacity
                    key={paymentId}
                    style={styles.row}
                    disabled={!canDelete}
                    onPress={() => confirmDeletePayment(paymentId, description)}
                    accessibilityRole={canDelete ? 'button' : undefined}
                    accessibilityHint={canDelete ? 'Delete this payment' : undefined}
                  >
                    <View style={styles.paymentIcon}>
                      <MaterialIcons name="payments" size={20} color={theme.onSecondaryContainer} />
                    </View>
                    <View style={styles.rowText}>
                      <ThemedText style={styles.rowTitle} numberOfLines={2}>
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
        )}

        <View>
          <SectionHeader
            title={formatMemberCount(group.members.length)}
            onSeeAll={openMembers}
            linkLabel={isOwner ? 'Manage' : 'See all'}
          />
          {group.members.slice(0, MEMBERS_SHOWN).map((member) => {
            const isYou = member.user_id === userId;
            return (
              <View key={member.id} style={styles.row}>
                <Avatar name={member.display_name} isYou={isYou} />
                <ThemedText style={[styles.rowTitle, styles.rowText]} numberOfLines={1}>
                  {member.display_name}
                  {isYou && <ThemedText style={styles.muted}> (you)</ThemedText>}
                </ThemedText>
              </View>
            );
          })}
          {group.members.length > MEMBERS_SHOWN && (
            <ThemedText style={[styles.muted, styles.more]}>
              and {group.members.length - MEMBERS_SHOWN} more
            </ThemedText>
          )}
        </View>

        {!isOwner && (
          <TouchableOpacity style={styles.leave} onPress={confirmLeave} accessibilityRole="button">
            <ThemedText style={styles.leaveText}>Leave group</ThemedText>
          </TouchableOpacity>
        )}
      </ScrollView>

      <View style={[styles.add, { bottom: insets.bottom + 8 }]}>
        <AddButton label="Add group expense" onPress={addExpense} />
      </View>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 8,
      gap: 16,
    },
    add: {
      position: 'absolute',
      alignSelf: 'center',
    },
    card: {
      paddingHorizontal: 20,
      paddingVertical: 16,
      gap: 8,
      borderRadius: 26,
      backgroundColor: theme.backgroundCard,
    },
    balanceHeadline: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 30,
      fontWeight: '600',
    },
    debtRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    debtText: {
      flex: 1,
      fontSize: 16,
    },
    debtAmount: {
      fontSize: 16,
      fontWeight: '700',
    },
    settleButton: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderRadius: 22,
      backgroundColor: theme.secondaryContainer,
    },
    settleText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.onSecondaryContainer,
    },
    owing: {
      color: theme.error,
    },
    owed: {
      color: theme.accent,
    },
    paymentIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.secondaryContainer,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 62,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    rowText: {
      flex: 1,
    },
    rowTitle: {
      fontSize: 17,
      lineHeight: 23,
    },
    amounts: {
      alignItems: 'flex-end',
    },
    amount: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '600',
    },
    small: {
      fontSize: 14,
      lineHeight: 19,
    },
    muted: {
      color: theme.textSecondary,
    },
    empty: {
      paddingVertical: 20,
      textAlign: 'center',
    },
    more: {
      paddingVertical: 8,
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
    leave: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    leaveText: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.error,
    },
  });
