import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseList } from '@/components/expense-list';
import { ExpenseRow } from '@/components/expense-row';
import { GroupExpenseRow } from '@/components/group-expense-row';
import { PersonalSummaryCard } from '@/components/personal-summary-card';
import { ALL, PlaceSwitcher } from '@/components/place-switcher';
import { ShareRow } from '@/components/share-row';
import { useTabBarSpace } from '@/components/tab-bar';
import { ThemedText } from '@/components/themed-text';
import { LinkRow } from '@/components/ui/LinkRow';
import { LinkRows } from '@/components/ui/LinkRows';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBudgets } from '@/hooks/use-budgets';
import { useIsOffline } from '@/hooks/use-is-offline';
import { useMonthSpending, type ListedExpense } from '@/hooks/use-month-spending';
import { usePlace } from '@/hooks/use-place';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, getCurrentMonth } from '@/utils/date';

export default function Expenses() {
  // Changes with each "See all" on Home, to start again at the current month.
  const { opened } = useLocalSearchParams<{ opened?: string }>();

  return <MonthExpenses key={opened} />;
}

function MonthExpenses() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const [month, setMonth] = useState(getCurrentMonth);
  const { place, setPlace, group, groups } = usePlace();
  const userId = useAuthContext().session?.user.id;
  const isOffline = useIsOffline();
  const { expenses, total, error, reload } = useMonthSpending(month, place);
  const { budgets } = useBudgets(month);
  const isAll = place === ALL;
  const isPersonal = !isAll && !group;
  const isCurrentMonth = month === getCurrentMonth();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const title = isAll
    ? 'All your spending'
    : group
      ? `${group.name} spending`
      : groups.length > 0
        ? 'Personal spending'
        : 'Spent';
  // No budget covers both personal and group spending. A group keeps only its current budgets, and
  // one for a whole trip doesn't fit a month.
  const budget = isPersonal
    ? budgets?.find(({ category_id }) => !category_id)?.amount
    : group?.budget_period === 'monthly' && isCurrentMonth
      ? (group.budget_amount ?? undefined)
      : undefined;

  // Offline is said at once, as a request can take long to give up.
  const problem =
    isOffline && !isPersonal && (!expenses || error)
      ? 'You are offline. Group expenses need a connection.'
      : error && `Could not load the latest expenses. ${error}`;

  function renderExpense(expense: ListedExpense) {
    if (expense.share) return <ShareRow share={expense.share} />;
    if (expense.groupExpense && group) {
      return <GroupExpenseRow expense={expense.groupExpense} group={group} userId={userId} />;
    }
    return <ExpenseRow expense={expense} place={isAll ? 'Personal' : undefined} />;
  }

  async function handleRefresh() {
    setIsRefreshing(true);
    await reload();
    setIsRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Expenses"
        isTab
        // It looks through personal expenses only.
        rightIcon={isPersonal ? 'search' : undefined}
        rightLabel="Search expenses"
        onRightPress={() => router.push('/personal/search')}
      />

      <ExpenseList
        expenses={expenses ?? []}
        renderExpense={renderExpense}
        showDayTotals
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={theme.textSecondary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <MonthSwitcher month={month} onChange={setMonth} />
            {groups.length > 0 && (
              <PlaceSwitcher groups={groups} value={place} onChange={setPlace} />
            )}
            <PersonalSummaryCard
              title={`${title} ${isCurrentMonth ? 'this month' : `in ${formatMonth(month)}`}`}
              budget={budget}
              expenses={expenses}
              total={total}
              error={problem}
            />
            {isPersonal && (
              <>
                <LinkRows
                  links={[
                    {
                      icon: 'wallet',
                      label: 'Budgets',
                      onPress: () =>
                        router.push({ pathname: '/personal/budgets', params: { month } }),
                    },
                    {
                      icon: 'categories',
                      label: 'Categories',
                      onPress: () => router.push('/personal/categories'),
                    },
                  ]}
                />
                <LinkRow
                  icon="calendar"
                  label="Upcoming payments"
                  onPress={() => router.push('/personal/upcoming')}
                />
              </>
            )}
            {group && (
              <LinkRows
                links={[
                  {
                    icon: 'groups',
                    label: 'Open group',
                    onPress: () => router.push(`/group/${group.id}`),
                  },
                  {
                    icon: 'categories',
                    label: 'Categories',
                    onPress: () => router.push(`/group/${group.id}/categories`),
                  },
                ]}
              />
            )}
            {problem && (
              <View style={styles.error}>
                <ThemedText style={styles.errorText}>{problem}</ThemedText>
                <TouchableOpacity onPress={reload} accessibilityRole="button">
                  <ThemedText style={styles.retry}>Try again</ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          expenses ? (
            <View style={styles.empty}>
              <ThemedText style={styles.emptyTitle}>
                {isCurrentMonth ? 'No expenses this month' : `No expenses in ${formatMonth(month)}`}
              </ThemedText>
              {isCurrentMonth && (
                <ThemedText style={styles.emptyText}>Tap + to add one.</ThemedText>
              )}
            </View>
          ) : problem ? undefined : (
            <ActivityIndicator color={theme.accent} style={styles.empty} />
          )
        }
      />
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
    },
    header: {
      gap: 16,
    },
    error: {
      padding: 16,
      gap: 8,
      borderRadius: 16,
      backgroundColor: theme.errorContainer,
    },
    errorText: {
      fontSize: 14,
      color: theme.onErrorContainer,
    },
    retry: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.onErrorContainer,
    },
    empty: {
      alignItems: 'center',
      gap: 4,
      marginTop: 48,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: '600',
    },
    emptyText: {
      fontSize: 14,
      color: theme.textSecondary,
    },
  });
