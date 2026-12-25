import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { Theme } from '@/constants/theme';
import type { Budget, Category, Expense } from '@/data/personal/types';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget, getBudgetBarColor, getBudgetStatus } from '@/utils/budget';
import { formatCurrency } from '@/utils/format';

const COUNT = 4;

type Props = { expenses: Expense[]; budgets: Budget[] };

/**
 * The month's largest categories, with what is left of their budgets. Categories close to or over
 * their budget always get a place, however little was spent on them.
 */
export function TopCategories({ expenses, budgets }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();

  const byCategory = new Map<string, { category: Category; spent: number }>();
  for (const { amount, category } of expenses) {
    const row = byCategory.get(category.id) ?? { category, spent: 0 };
    row.spent += amount;
    byCategory.set(category.id, row);
  }
  const rows = [...byCategory.values()]
    .map((row) => {
      const limit = budgets.find(({ category_id }) => category_id === row.category.id)?.amount;
      const needsAttention = limit !== undefined && getBudgetStatus(row.spent, limit) !== 'under';
      return { ...row, limit, needsAttention };
    })
    .sort((a, b) => Number(b.needsAttention) - Number(a.needsAttention) || b.spent - a.spent)
    .slice(0, COUNT)
    .sort((a, b) => b.spent - a.spent);

  return rows.map(({ category, spent, limit }) => (
    <TouchableOpacity
      key={category.id}
      style={styles.row}
      onPress={() => router.push('/personal/budgets')}
      accessibilityRole="button"
      accessibilityHint="Opens your budgets"
    >
      <CategoryIcon name={category.icon} size={38} />
      <View style={styles.info}>
        <ThemedText style={styles.name} numberOfLines={1}>
          {category.name}
        </ThemedText>
        {limit !== undefined && (
          <View style={styles.bar}>
            <ProgressBar
              percent={(spent / limit) * 100}
              color={getBudgetBarColor(theme, spent, limit)}
              trackColor={theme.surfaceContainerHighest}
            />
          </View>
        )}
      </View>
      <View style={styles.amounts}>
        <ThemedText style={styles.amount}>{formatCurrency(spent)}</ThemedText>
        {limit !== undefined && (
          <ThemedText style={[styles.left, spent > limit && styles.over]}>
            {describeBudget(spent, limit)}
          </ThemedText>
        )}
      </View>
    </TouchableOpacity>
  ));
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 64,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    info: {
      flex: 1,
      gap: 7,
    },
    name: {
      fontSize: 17,
      lineHeight: 23,
    },
    bar: {
      maxWidth: 160,
    },
    amounts: {
      alignItems: 'flex-end',
    },
    amount: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '600',
    },
    left: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    over: {
      fontWeight: '600',
      color: theme.error,
    },
  });
