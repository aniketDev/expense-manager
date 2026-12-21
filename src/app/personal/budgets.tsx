import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBudgets } from '@/hooks/use-budgets';
import { useCategories } from '@/hooks/use-categories';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import {
  BUDGET_CONFLICT_COLUMNS,
  describeBudget,
  getBudgetColor,
  toBudgetPeriod,
} from '@/utils/budget';
import { addMonths, formatMonth, getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { supabase } from '@/utils/supabase';

export default function Budgets() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const [month, setMonth] = useState(getCurrentMonth);
  const previousMonth = addMonths(month, -1);

  const { categories, error: categoriesError, reload: reloadCategories } = useCategories();
  const {
    expenses,
    total,
    error: expensesError,
    reload: reloadExpenses,
  } = useMonthlyExpenses(month);
  const { budgets, error: budgetsError, reload: reloadBudgets } = useBudgets(month);
  const { budgets: previousBudgets } = useBudgets(previousMonth);
  const [isCopying, setIsCopying] = useState(false);

  const error = categoriesError ?? expensesError ?? budgetsError;
  const isLoaded = !!(categories && expenses && budgets);

  const spentByCategory = new Map<string, number>();
  for (const { amount, category } of expenses ?? []) {
    spentByCategory.set(category.id, (spentByCategory.get(category.id) ?? 0) + amount);
  }
  const limitByCategory = new Map(budgets?.map((budget) => [budget.category_id, budget.amount]));
  const overallLimit = limitByCategory.get(null);

  function openBudget(category: string) {
    router.push({ pathname: '/personal/set-budget', params: { month, category } });
  }

  function handleRetry() {
    reloadCategories();
    reloadExpenses();
    reloadBudgets();
  }

  async function copyPreviousBudgets() {
    if (!session || !previousBudgets) return;
    setIsCopying(true);
    const { error } = await supabase.from('budgets').upsert(
      previousBudgets.map(({ category_id, amount }) => ({
        user_id: session.user.id,
        category_id,
        amount,
        period: 'monthly',
        ...toBudgetPeriod(month),
      })),
      // Keep any budget already set for this month.
      { onConflict: BUDGET_CONFLICT_COLUMNS, ignoreDuplicates: true },
    );
    setIsCopying(false);
    if (error) Alert.alert('Could not copy budgets', error.message);
    reloadBudgets();
  }

  const canCopy = budgets?.length === 0 && !!previousBudgets?.length;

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
          !error && <ActivityIndicator color={theme.primary} style={styles.loading} />
        ) : (
          <>
            <TouchableOpacity
              style={styles.overall}
              onPress={() => openBudget('overall')}
              accessibilityRole="button"
              accessibilityHint="Set or change your overall budget"
            >
              <ThemedText style={styles.overallLabel}>Overall</ThemedText>
              <ThemedText style={styles.overallAmount}>
                {formatCurrency(total)}
                {overallLimit !== undefined && (
                  <ThemedText style={styles.overallLimit}>
                    {' '}
                    of {formatCurrency(overallLimit)}
                  </ThemedText>
                )}
              </ThemedText>
              {overallLimit !== undefined ? (
                <>
                  <ProgressBar
                    percent={(total / overallLimit) * 100}
                    height={10}
                    color={getBudgetColor(theme, total, overallLimit)}
                    trackColor={theme.surfaceContainerHighest}
                  />
                  <ThemedText
                    style={[styles.status, { color: getBudgetColor(theme, total, overallLimit) }]}
                  >
                    {describeBudget(total, overallLimit)}
                  </ThemedText>
                </>
              ) : (
                <ThemedText style={styles.muted}>No overall budget. Tap to set one.</ThemedText>
              )}
            </TouchableOpacity>

            {canCopy && (
              <TouchableOpacity
                style={styles.copy}
                onPress={copyPreviousBudgets}
                disabled={isCopying}
                accessibilityRole="button"
              >
                <MaterialIcons name="content-copy" size={20} color={theme.secondary} />
                <ThemedText style={styles.copyText}>
                  {isCopying
                    ? 'Copying…'
                    : `Copy ${previousBudgets.length} ${previousBudgets.length === 1 ? 'budget' : 'budgets'} from ${formatMonth(previousMonth)}`}
                </ThemedText>
              </TouchableOpacity>
            )}

            <ThemedText style={styles.sectionTitle}>Categories</ThemedText>
            {categories.map(({ id, name, icon, color }) => {
              const spent = spentByCategory.get(id) ?? 0;
              const limit = limitByCategory.get(id);
              const statusColor = limit !== undefined && getBudgetColor(theme, spent, limit);

              return (
                <TouchableOpacity
                  key={id}
                  style={styles.row}
                  onPress={() => openBudget(id)}
                  accessibilityRole="button"
                  accessibilityHint="Set or change this category's budget"
                >
                  <View style={styles.rowTop}>
                    <View style={[styles.icon, { backgroundColor: color + '33' }]}>
                      <MaterialIcons name={getCategoryIcon(icon)} size={22} color={theme.text} />
                    </View>
                    <View style={styles.rowInfo}>
                      <ThemedText style={styles.name} numberOfLines={1}>
                        {name}
                      </ThemedText>
                      <ThemedText style={styles.muted}>
                        {limit !== undefined
                          ? `${formatCurrency(spent)} of ${formatCurrency(limit)}`
                          : `${formatCurrency(spent)} spent · No budget`}
                      </ThemedText>
                    </View>
                    {statusColor && (
                      <ThemedText style={[styles.status, { color: statusColor }]}>
                        {describeBudget(spent, limit!)}
                      </ThemedText>
                    )}
                  </View>
                  {statusColor && (
                    <ProgressBar
                      percent={(spent / limit!) * 100}
                      color={statusColor}
                      trackColor={theme.surfaceContainerHighest}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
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
      gap: 12,
    },
    overall: {
      gap: 12,
      padding: 20,
      marginTop: 4,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    overallLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    overallAmount: {
      fontSize: 28,
      lineHeight: 36,
      fontWeight: '700',
    },
    overallLimit: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    copy: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.secondary,
    },
    copyText: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      color: theme.secondary,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      marginTop: 12,
    },
    row: {
      gap: 12,
      padding: 12,
      paddingRight: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    rowTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    rowInfo: {
      flex: 1,
      gap: 2,
    },
    name: {
      fontSize: 16,
      fontWeight: '600',
    },
    muted: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    status: {
      fontSize: 13,
      fontWeight: '700',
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
