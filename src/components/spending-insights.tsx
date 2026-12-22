import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MonthlyTrendChart } from '@/components/monthly-trend-chart';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Theme } from '@/constants/theme';
import type { GroupMember } from '@/hooks/use-groups';
import { useSpendingHistory } from '@/hooks/use-spending-history';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import {
  categoryBreakdown,
  compareWithPreviousMonth,
  formatShare,
  paidByBreakdown,
  totalsByMonth,
} from '@/utils/insights';

const TREND_MONTHS = 6;

type Props = {
  title: string;
  /** Shows a group's spending, with who paid, instead of the user's personal spending. */
  group?: { id: string; members: GroupMember[]; userId: string };
  /** Monthly budgets to compare each month with: overall, and by category id. */
  budgets?: { overall: number | null; byCategory: Map<string, number> };
};

/** "₹500.00 left of a ₹2,000 budget", or how far over it is. */
function budgetStatus(spent: number, budget: number) {
  const difference = Math.round((budget - spent) * 100) / 100;
  return difference >= 0
    ? `${formatCurrency(difference)} left of a ${formatCurrency(budget, 0)} budget`
    : `${formatCurrency(-difference)} over a ${formatCurrency(budget, 0)} budget`;
}

/** A month's spending, how it compares and its trend, and where it went. */
export function SpendingInsights({ title, group, budgets }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const [month, setMonth] = useState(getCurrentMonth);
  // The chart ends at the current month until the user goes further back than it shows.
  const [chartEnd, setChartEnd] = useState(getCurrentMonth);
  // One extra month, so that the first month in the chart can be compared too.
  const { entries, error, reload } = useSpendingHistory(chartEnd, TREND_MONTHS + 1, group?.id);

  function changeMonth(next: string) {
    setMonth(next);
    const months = totalsByMonth([], chartEnd, TREND_MONTHS).map((row) => row.month);
    if (!months.includes(next)) setChartEnd(next);
  }

  const totals = entries ? totalsByMonth(entries, chartEnd, TREND_MONTHS + 1) : [];
  const index = totals.findIndex((row) => row.month === month);
  const total = totals[index]?.total ?? 0;
  const previous = index > 0 ? totals[index - 1].total : null;
  const categories = entries ? categoryBreakdown(entries, month) : [];
  const largest = categories[0]?.total ?? 0;
  const payers = group && entries ? paidByBreakdown(entries, month) : [];

  const nameOf = (memberId: string) => {
    const member = group?.members.find(({ id }) => id === memberId);
    return member?.user_id === group?.userId ? 'You' : (member?.display_name ?? 'Former member');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title={title} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MonthSwitcher month={month} onChange={changeMonth} />

        {error && (
          <View style={styles.error}>
            <ThemedText style={styles.errorText}>
              Could not load {group ? 'the spending' : 'your spending'}. {error}
            </ThemedText>
            <TouchableOpacity onPress={reload} accessibilityRole="button">
              <ThemedText style={styles.retry}>Try again</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {!entries ? (
          !error && <ActivityIndicator color={theme.primary} style={styles.loading} />
        ) : (
          <>
            <View style={styles.card}>
              <ThemedText style={styles.cardLabel}>Spent in {formatMonth(month)}</ThemedText>
              <ThemedText style={styles.total}>{formatCurrency(total)}</ThemedText>
              {budgets?.overall ? (
                <View style={styles.budget}>
                  <ProgressBar
                    percent={(total / budgets.overall) * 100}
                    color={total > budgets.overall ? theme.error : theme.progressFillGroup}
                    trackColor={theme.progressBackgroundGroup}
                  />
                  <ThemedText style={[styles.muted, total > budgets.overall && styles.over]}>
                    {budgetStatus(total, budgets.overall)}
                  </ThemedText>
                </View>
              ) : null}
              {previous !== null && (
                <View style={styles.comparison}>
                  <MaterialIcons
                    name={
                      total > previous
                        ? 'arrow-upward'
                        : total < previous
                          ? 'arrow-downward'
                          : 'drag-handle'
                    }
                    size={16}
                    color={theme.textSecondary}
                  />
                  <ThemedText style={styles.muted}>
                    {compareWithPreviousMonth(total, previous, month)}
                  </ThemedText>
                </View>
              )}
            </View>

            <View style={styles.card}>
              <ThemedText style={styles.cardLabel}>Last {TREND_MONTHS} months</ThemedText>
              <MonthlyTrendChart data={totals.slice(1)} selected={month} onSelect={changeMonth} />
            </View>

            <ThemedText style={styles.sectionTitle}>By category</ThemedText>
            {categories.length === 0 ? (
              <ThemedText style={styles.muted}>No expenses in {formatMonth(month)}.</ThemedText>
            ) : (
              <View style={styles.card}>
                {categories.map(({ category, total: spent, share }) => {
                  const budget = budgets?.byCategory.get(category.id);
                  return (
                    <View
                      key={category.id}
                      style={styles.categoryRow}
                      accessible
                      accessibilityLabel={`${category.name}, ${formatCurrency(spent)}, ${formatShare(share)} of the month${budget ? `, ${budgetStatus(spent, budget)}` : ''}`}
                    >
                      <View style={[styles.icon, { backgroundColor: category.color + '33' }]}>
                        <MaterialIcons
                          name={getCategoryIcon(category.icon)}
                          size={20}
                          color={theme.text}
                        />
                      </View>
                      <View style={styles.categoryInfo}>
                        <View style={styles.categoryText}>
                          <ThemedText style={styles.categoryName} numberOfLines={1}>
                            {category.name}
                          </ThemedText>
                          <ThemedText style={styles.categoryAmount}>
                            {formatCurrency(spent)}
                          </ThemedText>
                          <ThemedText style={styles.share}>{formatShare(share)}</ThemedText>
                        </View>
                        <ProgressBar
                          percent={(spent / largest) * 100}
                          color={theme.secondary}
                          trackColor={theme.surfaceContainerHighest}
                        />
                        {budget ? (
                          <ThemedText style={[styles.budgetText, spent > budget && styles.over]}>
                            {budgetStatus(spent, budget)}
                          </ThemedText>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            {budgets &&
              (budgets.overall || budgets.byCategory.size > 0) &&
              month !== getCurrentMonth() && (
                <ThemedText style={[styles.muted, styles.note]}>
                  Past months are compared with the current budgets.
                </ThemedText>
              )}

            {payers.length > 0 && (
              <>
                <ThemedText style={styles.sectionTitle}>Paid by</ThemedText>
                <View style={styles.card}>
                  {payers.map(({ memberId, total: paid, share }) => (
                    <View
                      key={memberId}
                      style={styles.categoryRow}
                      accessible
                      accessibilityLabel={`${nameOf(memberId)} paid ${formatCurrency(paid)}, ${formatShare(share)} of the month`}
                    >
                      <Avatar name={nameOf(memberId)} isYou={nameOf(memberId) === 'You'} />
                      <View style={styles.categoryInfo}>
                        <View style={styles.categoryText}>
                          <ThemedText style={styles.categoryName} numberOfLines={1}>
                            {nameOf(memberId)}
                          </ThemedText>
                          <ThemedText style={styles.categoryAmount}>
                            {formatCurrency(paid)}
                          </ThemedText>
                          <ThemedText style={styles.share}>{formatShare(share)}</ThemedText>
                        </View>
                        <ProgressBar
                          percent={share * 100}
                          color={theme.progressFillGroup}
                          trackColor={theme.surfaceContainerHighest}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}
          </>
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
    content: {
      padding: 20,
      paddingBottom: 40,
      gap: 16,
    },
    card: {
      gap: 16,
      padding: 20,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    cardLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    total: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: '700',
      marginTop: -8,
    },
    comparison: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: -8,
    },
    muted: {
      flexShrink: 1,
      fontSize: 14,
      color: theme.textSecondary,
    },
    budget: {
      gap: 8,
    },
    budgetText: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    over: {
      color: theme.error,
      fontWeight: '600',
    },
    note: {
      textAlign: 'center',
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      marginTop: 8,
    },
    categoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    categoryInfo: {
      flex: 1,
      gap: 8,
    },
    categoryText: {
      flexDirection: 'row',
      alignItems: 'baseline',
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
    share: {
      width: 40,
      textAlign: 'right',
      fontSize: 13,
      color: theme.textSecondary,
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
    loading: {
      marginTop: 48,
    },
  });
