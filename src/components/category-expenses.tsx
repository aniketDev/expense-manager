import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryIcon } from '@/components/category-icon';
import { groupByDay } from '@/components/expense-list';
import { ThemedText } from '@/components/themed-text';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryTint } from '@/constants/category-colors';
import { CATEGORY_ICONS } from '@/constants/category-icons';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget } from '@/utils/budget';
import { formatDayLabel, formatMonth, getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

type Entry = { id: string; amount: number; expense_date: string };

type Props<T extends Entry> = {
  /** The category, or a merchant with the icon of its category. */
  category: { name: string; icon: string };
  /** First day of the month (`YYYY-MM-01`). */
  month: string;
  onMonthChange: (month: string) => void;
  /** Its expenses in the month, newest first; `null` until they load. */
  expenses: T[] | null;
  error: string | null;
  onRetry: () => void;
  /** The category's budget for the month, if it has one. */
  budget?: number;
  /** Adds a link for setting or changing the budget. */
  onSetBudget?: () => void;
  renderExpense: (expense: T) => ReactNode;
  /** The user's part of a group expense, to add up only those. */
  shareOf?: (expense: T) => number;
};

/** A month's expenses in one category or at one merchant, personal or a group's, under a card in the category's colour. */
export function CategoryExpenses<T extends Entry>({
  category,
  month,
  onMonthChange,
  expenses,
  error,
  onRetry,
  budget,
  onSetBudget,
  renderExpense,
  shareOf,
}: Props<T>) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { bottom } = useSafeAreaInsets();
  const isCurrentMonth = month === getCurrentMonth();
  const total =
    expenses?.reduce((sum, expense) => sum + (shareOf?.(expense) ?? expense.amount), 0) ?? 0;
  const count = expenses?.length ?? 0;
  const icon = CATEGORY_ICONS[category.icon];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title={category.name} />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <MonthSwitcher month={month} onChange={onMonthChange} />

        <View
          style={[
            styles.card,
            { backgroundColor: icon ? getCategoryTint(icon.color) : theme.hero },
          ]}
        >
          <View style={styles.icon} pointerEvents="none">
            <View style={styles.tilt}>
              <CategoryIcon name={category.icon} size={76} />
            </View>
          </View>

          <View style={styles.text}>
            <ThemedText style={styles.label}>
              {shareOf ? 'Your share' : 'Spent'}{' '}
              {isCurrentMonth ? 'this month' : `in ${formatMonth(month)}`}
            </ThemedText>
            <ThemedText style={styles.total} numberOfLines={1} adjustsFontSizeToFit>
              {expenses ? formatCurrency(total) : '—'}
            </ThemedText>
            <ThemedText style={styles.label}>
              {expenses ? `${count} ${count === 1 ? 'expense' : 'expenses'}` : ' '}
            </ThemedText>
          </View>

          {budget !== undefined && expenses && (
            <ProgressBar
              percent={(total / budget) * 100}
              height={10}
              color={theme.onHero}
              trackColor={theme.progressBackground}
            />
          )}
          {(budget !== undefined || onSetBudget) && (
            <View style={styles.budget}>
              {budget !== undefined && (
                <ThemedText style={styles.budgetText}>
                  {expenses ? `${describeBudget(total, budget)} of ` : 'Budget '}
                  {formatCurrency(budget)}
                </ThemedText>
              )}
              {onSetBudget && (
                <TouchableOpacity
                  style={styles.budgetButton}
                  onPress={onSetBudget}
                  accessibilityRole="button"
                  accessibilityLabel={`${budget === undefined ? 'Set a' : 'Change the'} budget for ${category.name}`}
                >
                  <ThemedText style={[styles.label, styles.link]}>
                    {budget === undefined ? 'Set a budget' : 'Change'}
                  </ThemedText>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {error && (
          <View style={styles.error}>
            <ThemedText style={styles.errorText}>Could not load the expenses. {error}</ThemedText>
            <TouchableOpacity onPress={onRetry} accessibilityRole="button">
              <ThemedText style={styles.retry}>Try again</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {!expenses ? (
          !error && <ActivityIndicator color={theme.accent} style={styles.empty} />
        ) : count === 0 ? (
          <ThemedText style={[styles.empty, styles.emptyText]}>
            Nothing spent on this {isCurrentMonth ? 'yet this month' : `in ${formatMonth(month)}`}.
          </ThemedText>
        ) : (
          groupByDay(expenses).map(({ day, data }) => (
            <View key={day}>
              <ThemedText style={styles.day}>{formatDayLabel(day)}</ThemedText>
              {data.map((expense, index) => (
                <View key={expense.id} style={index > 0 && styles.divider}>
                  {renderExpense(expense)}
                </View>
              ))}
            </View>
          ))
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
      paddingHorizontal: 20,
      gap: 16,
    },
    card: {
      padding: 20,
      gap: 12,
      borderRadius: 26,
      overflow: 'hidden',
    },
    icon: {
      position: 'absolute',
      top: 16,
      right: 14,
      width: 104,
      height: 104,
      borderRadius: 52,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.heroGlow,
    },
    tilt: {
      transform: [{ rotate: '10deg' }],
    },
    text: {
      // Leaves the right side to the icon.
      marginRight: 108,
    },
    label: {
      fontSize: 15,
      lineHeight: 21,
      fontWeight: '600',
      color: theme.onHero,
    },
    total: {
      fontFamily: Fonts.heading,
      fontSize: 42,
      lineHeight: 54,
      fontWeight: '700',
      color: theme.onHero,
    },
    budget: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      // The button is taller than its text, to be easy to press.
      marginVertical: -10,
      minHeight: 44,
    },
    budgetText: {
      flex: 1,
      fontSize: 15,
      lineHeight: 21,
      fontWeight: '600',
      color: theme.onHero,
    },
    budgetButton: {
      minHeight: 44,
      justifyContent: 'center',
    },
    link: {
      textDecorationLine: 'underline',
    },
    day: {
      marginTop: 4,
      marginBottom: 4,
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    divider: {
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    empty: {
      marginTop: 32,
    },
    emptyText: {
      textAlign: 'center',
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
  });
