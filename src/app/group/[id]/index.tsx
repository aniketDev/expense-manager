import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BudgetCard, BudgetProgress } from '@/components/budget-card';
import { GroupTimeline } from '@/components/group-timeline';
import { Icon } from '@/components/icon';
import { ModalLoadState } from '@/components/modal-load-state';
import { NotificationAsk } from '@/components/notification-ask';
import { ThemedText } from '@/components/themed-text';
import { AddButton } from '@/components/ui/AddButton';
import { Avatar } from '@/components/ui/Avatar';
import { LinkRows } from '@/components/ui/LinkRows';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Fonts, type Theme } from '@/constants/theme';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useGroupActivity, type GroupSettlement } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { showDialog } from '@/utils/dialog';
import { formatCurrency } from '@/utils/format';
import { formatMemberCount } from '@/utils/group';
import { groupSpent, spentLabel } from '@/utils/group-spending';
import { computeBalances, fromPaise, simplifyDebts } from '@/utils/split';
import { supabase } from '@/utils/supabase';

const AVATARS_SHOWN = 4;

export default function GroupDetail() {
  // `isNew` when the user has just created or joined it.
  const { id, isNew } = useLocalSearchParams<{ id: string; isNew?: string }>();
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
    return <ModalLoadState title="Group" error={error} onRetry={reload} backIcon="back" />;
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
  const hasActivity = !!activity && activity.expenses.length + activity.settlements.length > 0;
  // Only the creator can add people.
  const isAlone = isOwner && group.members.length === 1 && myBalance === 0;
  const debts = balances ? simplifyDebts(balances) : [];

  function settle(from: string, to: string, paise: number) {
    router.push({
      pathname: '/group/[id]/settle',
      params: { id, from, to, amount: fromPaise(paise).toFixed(2) },
    });
  }

  const describePayment = ({ from_member, to_member }: GroupSettlement) =>
    `${nameOf(from_member)} paid ${to_member === myMemberId ? 'you' : nameOf(to_member)}`;

  function confirmDeletePayment(payment: GroupSettlement) {
    showDialog(
      'Delete this payment?',
      `${describePayment(payment)} ${formatCurrency(payment.amount)}. The balances change back.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('group_settlements')
              .delete()
              .eq('id', payment.id);
            if (error) showDialog('Could not delete payment', error.message);
            reloadActivity();
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {isNew && (
        <NotificationAsk
          askedKey="spendnest.asked-notifications"
          title={`Hear about ${group.name}`}
          text="Get a notification when someone adds an expense you share, records a payment with you, or the budget is nearly used."
        />
      )}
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
        <TouchableOpacity
          style={styles.members}
          onPress={() => router.push(`/group/${id}/members`)}
          accessibilityRole="button"
          accessibilityHint="Shows the members"
        >
          <View style={styles.avatars}>
            {group.members.slice(0, AVATARS_SHOWN).map((member, index) => (
              <View key={member.id} style={[styles.avatarRing, index > 0 && styles.avatarOverlap]}>
                <Avatar name={member.display_name} size={28} isYou={member.user_id === userId} />
              </View>
            ))}
          </View>
          <ThemedText style={styles.membersText}>
            {formatMemberCount(group.members.length)}
          </ThemedText>
          <Icon name="chevron-right" size={18} strokeWidth={2.2} color={theme.textSecondary} />
        </TouchableOpacity>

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

        {balances && isAlone && (
          <View style={styles.card}>
            <ThemedText style={styles.balanceHeadline}>Add people to split costs</ThemedText>
            <ThemedText style={styles.muted}>They don&apos;t need an account.</ThemedText>
            <TouchableOpacity
              style={[styles.settleButton, styles.addPerson]}
              onPress={() => router.push(`/group/${id}/member`)}
              accessibilityRole="button"
            >
              <Icon name="add" size={20} strokeWidth={2.2} color={theme.onSecondaryContainer} />
              <ThemedText style={styles.settleText}>Add a person</ThemedText>
            </TouchableOpacity>
          </View>
        )}
        {hasActivity && balances && !isAlone && (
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
                  <ThemedText style={styles.debtText} numberOfLines={3}>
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

        <LinkRows
          links={[
            {
              icon: 'trend',
              label: 'Insights',
              onPress: () => router.push(`/group/${id}/insights`),
            },
            {
              icon: 'categories',
              label: 'Categories',
              onPress: () => router.push(`/group/${id}/categories`),
            },
          ]}
        />

        {activity &&
          (!hasActivity ? (
            <ThemedText style={[styles.muted, styles.empty]}>
              No expenses yet. Tap + to add the first one.
            </ThemedText>
          ) : (
            <GroupTimeline
              {...activity}
              group={group}
              userId={userId}
              describePayment={describePayment}
              onDeletePayment={confirmDeletePayment}
            />
          ))}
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
    addPerson: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      alignItems: 'center',
      gap: 8,
      marginTop: 4,
      paddingLeft: 14,
    },
    members: {
      flexDirection: 'row',
      alignSelf: 'center',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      // Close to the group's name, as it belongs to it.
      marginTop: -14,
      marginBottom: -8,
    },
    avatars: {
      flexDirection: 'row',
    },
    avatarRing: {
      borderRadius: 16,
      borderWidth: 2,
      borderColor: theme.background,
    },
    avatarOverlap: {
      marginLeft: -7,
    },
    membersText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    muted: {
      color: theme.textSecondary,
    },
    empty: {
      paddingVertical: 20,
      textAlign: 'center',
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
  });
