import { ThemedText } from '@/components/themed-text';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Theme } from '@/constants/theme';

const CATEGORIES = [
  {
    name: 'Food & Dining',
    spent: 850.2,
    budget: 1000,
    color: '#FF6B6B',
    icon: 'restaurant' as const,
  },
  {
    name: 'Transportation',
    spent: 320.0,
    budget: 400,
    color: '#4DABF7',
    icon: 'directions-car' as const,
  },
  { name: 'Entertainment', spent: 450.0, budget: 300, color: '#FAB005', icon: 'movie' as const },
  { name: 'Utilities', spent: 120.5, budget: 200, color: '#51CF66', icon: 'flash-on' as const },
  { name: 'Other', spent: 109.3, budget: 100, color: '#BE4BDB', icon: 'more-horiz' as const },
];

export default function BudgetTracker() {
  const theme = useTheme();
  const styles = createStyles(theme);

  const totalSpent = CATEGORIES.reduce((acc, cat) => acc + cat.spent, 0);
  const totalBudget = CATEGORIES.reduce((acc, cat) => acc + cat.budget, 0);
  const overallProgress = (totalSpent / totalBudget) * 100;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Budget Tracker" rightIcon="edit" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Monthly Summary */}
        <View style={styles.summaryCard}>
          <ThemedText style={styles.summaryLabel}>Total Monthly Spending</ThemedText>
          <View style={styles.summaryAmountRow}>
            <ThemedText style={styles.summaryAmount}>{formatCurrency(totalSpent)}</ThemedText>
            <ThemedText style={styles.summaryBudget}>/ {formatCurrency(totalBudget, 0)}</ThemedText>
          </View>

          <View style={styles.chartContainer}>
            <ProgressBar
              percent={overallProgress}
              height={12}
              color={overallProgress > 100 ? theme.error : theme.secondary}
              trackColor={theme.surfaceContainerHighest}
            />
            <View style={styles.chartLabels}>
              <ThemedText style={styles.chartStatus}>
                {overallProgress > 100 ? 'Over Budget' : 'On Track'}
              </ThemedText>
              <ThemedText style={styles.chartPercent}>{Math.round(overallProgress)}%</ThemedText>
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Category Breakdown</ThemedText>
        </View>

        <View style={styles.categoryList}>
          {CATEGORIES.map((cat) => {
            const isOver = cat.spent > cat.budget;

            return (
              <View key={cat.name} style={styles.categoryCard}>
                <View style={styles.categoryHeader}>
                  <View style={[styles.categoryIconBox, { backgroundColor: cat.color + '20' }]}>
                    <MaterialIcons name={cat.icon} size={20} color={cat.color} />
                  </View>
                  <View style={styles.categoryInfo}>
                    <ThemedText style={styles.categoryName}>{cat.name}</ThemedText>
                    <ThemedText style={styles.categoryAmount}>
                      {formatCurrency(cat.spent)}{' '}
                      <ThemedText style={styles.categoryBudgetLabel}>
                        of {formatCurrency(cat.budget, 0)}
                      </ThemedText>
                    </ThemedText>
                  </View>
                  {isOver && (
                    <View style={styles.overBadge}>
                      <ThemedText style={styles.overText}>Over</ThemedText>
                    </View>
                  )}
                </View>

                <ProgressBar
                  percent={(cat.spent / cat.budget) * 100}
                  color={cat.color}
                  trackColor={theme.surfaceContainerHighest}
                />
              </View>
            );
          })}
        </View>

        {/* Action Button */}
        <TouchableOpacity style={styles.adjustButton} activeOpacity={0.8}>
          <MaterialIcons name="settings-applications" size={20} color={theme.onPrimary} />
          <ThemedText style={styles.adjustButtonText}>Adjust Budgets</ThemedText>
        </TouchableOpacity>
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
    scrollContainer: {
      padding: 20,
      paddingBottom: 40,
    },
    summaryCard: {
      backgroundColor: theme.backgroundCard,
      borderRadius: 24,
      padding: 24,
      marginBottom: 32,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 12,
      elevation: 4,
    },
    summaryLabel: {
      fontSize: 14,
      color: theme.textSecondary,
      fontWeight: '500',
      marginBottom: 8,
    },
    summaryAmountRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginBottom: 24,
    },
    summaryAmount: {
      fontSize: 32,
      fontWeight: '700',
      color: theme.text,
    },
    summaryBudget: {
      fontSize: 16,
      color: theme.textMuted,
      marginLeft: 8,
      fontWeight: '500',
    },
    chartContainer: {
      gap: 12,
    },
    chartLabels: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    chartStatus: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    chartPercent: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.text,
    },
    sectionHeader: {
      marginBottom: 16,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.text,
    },
    categoryList: {
      gap: 16,
      marginBottom: 32,
    },
    categoryCard: {
      backgroundColor: theme.backgroundCard,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
    },
    categoryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    categoryIconBox: {
      width: 44,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    categoryInfo: {
      flex: 1,
    },
    categoryName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.text,
      marginBottom: 2,
    },
    categoryAmount: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    categoryBudgetLabel: {
      fontSize: 14,
      fontWeight: '400',
      color: theme.textMuted,
    },
    overBadge: {
      backgroundColor: theme.errorContainer,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    overText: {
      fontSize: 10,
      fontWeight: '700',
      color: theme.error,
    },
    adjustButton: {
      backgroundColor: theme.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 16,
      borderRadius: 16,
      gap: 12,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    },
    adjustButtonText: {
      color: theme.onPrimary,
      fontSize: 16,
      fontWeight: '600',
    },
  });
