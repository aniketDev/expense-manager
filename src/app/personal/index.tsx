import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseRow } from '@/components/expense-row';
import { PersonalSummaryCard } from '@/components/personal-summary-card';
import { ThemedText } from '@/components/themed-text';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useMonthlyExpenses, type Expense } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, formatMonth, getCurrentMonth } from '@/utils/date';

/** Groups expenses that are already sorted by date. */
function groupByDay(expenses: Expense[]) {
  const sections: { day: string; data: Expense[] }[] = [];
  for (const expense of expenses) {
    const current = sections.at(-1);
    if (current?.day === expense.expense_date) current.data.push(expense);
    else sections.push({ day: expense.expense_date, data: [expense] });
  }
  return sections;
}

export default function Personal() {
  const theme = useTheme();
  const styles = createStyles(theme);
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
      <ScreenHeader title="Personal" />

      <SectionList
        sections={groupByDay(expenses ?? [])}
        keyExtractor={(expense) => expense.id}
        renderItem={({ item }) => <ExpenseRow expense={item} />}
        renderSectionHeader={({ section }) => (
          <ThemedText style={styles.day}>{formatDayLabel(section.day)}</ThemedText>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
    content: {
      padding: 20,
      paddingBottom: 40,
    },
    header: {
      gap: 16,
    },
    day: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
      marginTop: 24,
      marginBottom: 12,
    },
    separator: {
      height: 12,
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
