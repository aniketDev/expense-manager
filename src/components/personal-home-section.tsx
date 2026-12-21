import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ExpenseRow } from '@/components/expense-row';
import { PersonalSummaryCard } from '@/components/personal-summary-card';
import { ThemedText } from '@/components/themed-text';
import { LinkRow } from '@/components/ui/LinkRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { Theme } from '@/constants/theme';
import { useBudgets } from '@/hooks/use-budgets';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget, getBudgetColor, getBudgetStatus } from '@/utils/budget';
import { getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const RECENT_COUNT = 3;

/** Home's Personal section: this month's spending, budgets that need attention, recent expenses. */
export function PersonalHomeSection() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { expenses, total, error } = useMonthlyExpenses();
  const { budgets } = useBudgets(getCurrentMonth());

  const spentByCategory = new Map<string, number>();
  const names = new Map<string, string>();
  for (const { amount, category } of expenses ?? []) {
    spentByCategory.set(category.id, (spentByCategory.get(category.id) ?? 0) + amount);
    names.set(category.id, category.name);
  }

  const overall = budgets?.find((budget) => !budget.category_id);
  // Categories at 75% of their budget or more, the furthest over first.
  const attention = expenses
    ? (budgets ?? [])
        .filter((budget) => budget.category_id && names.has(budget.category_id))
        .map((budget) => ({
          id: budget.category_id!,
          name: names.get(budget.category_id!)!,
          spent: spentByCategory.get(budget.category_id!)!,
          limit: budget.amount,
        }))
        .filter(({ spent, limit }) => getBudgetStatus(spent, limit) !== 'under')
        .sort((a, b) => b.spent / b.limit - a.spent / a.limit)
    : [];

  return (
    <View style={styles.section}>
      <ThemedText style={styles.title}>Personal</ThemedText>
      <PersonalSummaryCard expenses={expenses} total={total} error={error} linkToPersonal />

      {expenses && overall && (
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/personal/budgets')}
          accessibilityRole="button"
          accessibilityHint="Opens your budgets"
        >
          <View style={styles.cardRow}>
            <ThemedText style={styles.cardTitle}>Monthly budget</ThemedText>
            <ThemedText
              style={[styles.status, { color: getBudgetColor(theme, total, overall.amount) }]}
            >
              {describeBudget(total, overall.amount)}
            </ThemedText>
          </View>
          <ProgressBar
            percent={(total / overall.amount) * 100}
            color={getBudgetColor(theme, total, overall.amount)}
            trackColor={theme.surfaceContainerHighest}
          />
          <ThemedText style={styles.muted}>
            {formatCurrency(total)} of {formatCurrency(overall.amount)}
          </ThemedText>
        </TouchableOpacity>
      )}

      {attention.length > 0 && (
        <View style={styles.card}>
          <ThemedText style={styles.cardTitle}>Needs attention</ThemedText>
          {attention.map(({ id, name, spent, limit }) => {
            const isOver = spent > limit;
            const color = getBudgetColor(theme, spent, limit);
            return (
              <TouchableOpacity
                key={id}
                style={styles.cardRow}
                onPress={() => router.push('/personal/budgets')}
                accessibilityRole="button"
                accessibilityLabel={`${name}, ${isOver ? 'over budget' : 'close to its budget'}, ${describeBudget(spent, limit)}`}
              >
                <MaterialIcons name={isOver ? 'error' : 'warning'} size={20} color={color} />
                <ThemedText style={styles.attentionName} numberOfLines={1}>
                  {name}
                </ThemedText>
                <ThemedText style={[styles.status, { color }]}>
                  {describeBudget(spent, limit)}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {expenses && expenses.length > 0 && (
        <>
          <View style={styles.cardRow}>
            <ThemedText style={styles.subtitle}>Recent</ThemedText>
            <TouchableOpacity
              onPress={() => router.push('/personal')}
              accessibilityRole="button"
              hitSlop={12}
            >
              <ThemedText style={styles.seeAll}>See all</ThemedText>
            </TouchableOpacity>
          </View>
          {expenses.slice(0, RECENT_COUNT).map((expense) => (
            <ExpenseRow key={expense.id} expense={expense} />
          ))}
        </>
      )}

      <LinkRow icon="insights" label="Insights" onPress={() => router.push('/personal/insights')} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      gap: 16,
    },
    title: {
      fontSize: 20,
      fontWeight: '600',
      letterSpacing: -0.5,
    },
    subtitle: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
    },
    seeAll: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.secondary,
    },
    card: {
      gap: 12,
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    cardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    cardTitle: {
      flex: 1,
      fontSize: 15,
      fontWeight: '600',
    },
    attentionName: {
      flex: 1,
      fontSize: 15,
    },
    status: {
      fontSize: 14,
      fontWeight: '700',
    },
    muted: {
      fontSize: 13,
      color: theme.textSecondary,
    },
  });
