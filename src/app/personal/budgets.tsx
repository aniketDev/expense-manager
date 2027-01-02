import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BudgetCard, BudgetProgress } from '@/components/budget-card';
import { CategoryIcon } from '@/components/category-icon';
import { CopyBudgets } from '@/components/copy-budgets';
import { ThemedText } from '@/components/themed-text';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { Theme } from '@/constants/theme';
import { useBudgets } from '@/hooks/use-budgets';
import { useCategories } from '@/hooks/use-categories';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { usePlannedPayments } from '@/hooks/use-planned-payments';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget, getBudgetBarColor } from '@/utils/budget';
import { formatMonth, getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { personalDueIn } from '@/utils/planned';

export default function Budgets() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  // `month` when opened from a month in Expenses, as `YYYY-MM-01`.
  const { month: openedMonth } = useLocalSearchParams<{ month?: string }>();
  const [month, setMonth] = useState(openedMonth ?? getCurrentMonth());
  const isPast = month < getCurrentMonth();

  const { categories, error: categoriesError, reload: reloadCategories } = useCategories();
  const {
    expenses,
    total,
    error: expensesError,
    reload: reloadExpenses,
  } = useMonthlyExpenses(month);
  const { budgets, error: budgetsError, reload: reloadBudgets } = useBudgets(month);

  const { payments } = usePlannedPayments();
  const error = categoriesError ?? expensesError ?? budgetsError;
  const isLoaded = !!(categories && expenses && budgets);

  const spentByCategory = new Map<string, number>();
  for (const { amount, category } of expenses ?? []) {
    spentByCategory.set(category.id, (spentByCategory.get(category.id) ?? 0) + amount);
  }
  const limitByCategory = new Map(budgets?.map((budget) => [budget.category_id, budget.amount]));
  const overallLimit = limitByCategory.get(null);

  const withBudget = categories?.filter(({ id }) => limitByCategory.has(id)) ?? [];
  const withoutBudget = categories?.filter(({ id }) => !limitByCategory.has(id)) ?? [];

  function openBudget(category: string) {
    router.push({ pathname: '/personal/set-budget', params: { month, category } });
  }

  function handleRetry() {
    reloadCategories();
    reloadExpenses();
    reloadBudgets();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Budgets" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MonthSwitcher month={month} onChange={setMonth} />

        {error && (
          <View style={styles.error}>
            <ThemedText style={styles.errorText}>Could not load everything. {error}</ThemedText>
            <TouchableOpacity onPress={handleRetry} accessibilityRole="button">
              <ThemedText style={styles.retry}>Try again</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {!isLoaded ? (
          !error && <ActivityIndicator color={theme.accent} style={styles.loading} />
        ) : (
          <>
            <BudgetCard
              expenses={expenses}
              total={total}
              budget={overallLimit}
              error={expensesError}
              spentLabel={isPast ? `Spent in ${formatMonth(month)}` : undefined}
              leftLabel={isPast ? 'Left over' : undefined}
              due={month === getCurrentMonth() ? personalDueIn(payments, month) : 0}
              onPress={() => openBudget('overall')}
              pressHint="Set or change your overall budget"
            >
              {overallLimit !== undefined && (
                <BudgetProgress spent={total} budget={overallLimit} canChange />
              )}
            </BudgetCard>

            <CopyBudgets month={month} budgets={budgets} onCopied={reloadBudgets} />

            {withBudget.length > 0 && (
              <View>
                <SectionHeader title="Category budgets" />
                {withBudget.map(({ id, name, icon }) => {
                  const spent = spentByCategory.get(id) ?? 0;
                  const limit = limitByCategory.get(id)!;
                  return (
                    <TouchableOpacity
                      key={id}
                      style={styles.row}
                      onPress={() => openBudget(id)}
                      accessibilityRole="button"
                      accessibilityHint="Change this category's budget"
                    >
                      <CategoryIcon name={icon} size={38} />
                      <View style={styles.budget}>
                        <View style={styles.line}>
                          <ThemedText style={styles.name} numberOfLines={1}>
                            {name}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.left,
                              { color: spent > limit ? theme.error : theme.text },
                            ]}
                          >
                            {describeBudget(spent, limit)}
                          </ThemedText>
                        </View>
                        <ProgressBar
                          percent={(spent / limit) * 100}
                          color={getBudgetBarColor(theme, spent, limit)}
                        />
                        <ThemedText style={styles.muted}>
                          {formatCurrency(spent)} of {formatCurrency(limit)}
                        </ThemedText>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {withoutBudget.length > 0 && (
              <View>
                <SectionHeader title={withBudget.length > 0 ? 'No budget yet' : 'Categories'} />
                {withoutBudget.map(({ id, name, icon }) => (
                  <TouchableOpacity
                    key={id}
                    style={styles.row}
                    onPress={() => openBudget(id)}
                    accessibilityRole="button"
                    accessibilityHint="Set a budget for this category"
                  >
                    <CategoryIcon name={icon} size={38} />
                    <View style={styles.info}>
                      <ThemedText style={styles.plainName} numberOfLines={1}>
                        {name}
                      </ThemedText>
                      <ThemedText style={styles.muted}>
                        {formatCurrency(spentByCategory.get(id) ?? 0)} spent
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.set}>Set</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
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
      paddingHorizontal: 20,
      paddingBottom: 40,
      gap: 16,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 64,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    budget: {
      flex: 1,
      gap: 5,
    },
    line: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 12,
    },
    info: {
      flex: 1,
    },
    name: {
      flex: 1,
      fontSize: 17,
      lineHeight: 23,
    },
    plainName: {
      fontSize: 17,
      lineHeight: 23,
    },
    left: {
      fontSize: 15,
      fontWeight: '700',
    },
    muted: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    set: {
      paddingHorizontal: 8,
      fontSize: 15,
      fontWeight: '700',
      color: theme.accent,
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
