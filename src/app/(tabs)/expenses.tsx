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
import { PersonalSummaryCard } from '@/components/personal-summary-card';
import { useTabBarSpace } from '@/components/tab-bar';
import { ThemedText } from '@/components/themed-text';
import { LinkRows } from '@/components/ui/LinkRows';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useBudgets } from '@/hooks/use-budgets';
import { useGroups } from '@/hooks/use-groups';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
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
  const { expenses, total, error, reload } = useMonthlyExpenses(month);
  const { budgets } = useBudgets(month);
  // Group expenses are never listed here, which only needs saying to people in groups.
  const { groups } = useGroups();
  const isCurrentMonth = month === getCurrentMonth();
  const [isRefreshing, setIsRefreshing] = useState(false);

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
        rightIcon="search"
        rightLabel="Search expenses"
        onRightPress={() => router.push('/personal/search')}
      />

      <ExpenseList
        expenses={expenses ?? []}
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
            <PersonalSummaryCard
              title={`${groups?.length ? 'Personal spending' : 'Spent'} ${isCurrentMonth ? 'this month' : `in ${formatMonth(month)}`}`}
              budget={budgets?.find(({ category_id }) => !category_id)?.amount}
              expenses={expenses}
              total={total}
              error={error}
            />
            <LinkRows
              links={[
                {
                  icon: 'wallet',
                  label: 'Budgets',
                  onPress: () => router.push({ pathname: '/personal/budgets', params: { month } }),
                },
                {
                  icon: 'categories',
                  label: 'Categories',
                  onPress: () => router.push('/personal/categories'),
                },
              ]}
            />
            {error && (
              <View style={styles.error}>
                <ThemedText style={styles.errorText}>
                  Could not load the latest expenses. {error}
                </ThemedText>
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
          ) : error ? undefined : (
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
