import { useRouter } from 'expo-router';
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
import { ThemedText } from '@/components/themed-text';
import { LinkRow } from '@/components/ui/LinkRow';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, getCurrentMonth } from '@/utils/date';

export default function Personal() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const [month, setMonth] = useState(getCurrentMonth);
  const { expenses, total, error, reload } = useMonthlyExpenses(month);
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
        title="Personal"
        rightIcon="search"
        onRightPress={() => router.push('/personal/search')}
      />

      <ExpenseList
        expenses={expenses ?? []}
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
              title={isCurrentMonth ? undefined : `Spent in ${formatMonth(month)}`}
              expenses={expenses}
              total={total}
              error={error}
            />
            <View style={styles.links}>
              <LinkRow
                icon="savings"
                label="Budgets"
                onPress={() => router.push('/personal/budgets')}
              />
              <LinkRow
                icon="insights"
                label="Insights"
                onPress={() => router.push('/personal/insights')}
              />
              <LinkRow
                icon="category"
                label="Categories"
                onPress={() => router.push('/personal/categories')}
              />
            </View>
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
                <ThemedText style={styles.emptyText}>Add one and it will show up here.</ThemedText>
              )}
            </View>
          ) : error ? undefined : (
            <ActivityIndicator color={theme.primary} style={styles.empty} />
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
    header: {
      gap: 16,
    },
    links: {
      gap: 12,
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
