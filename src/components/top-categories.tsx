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

const COUNT = 3;
/** Categories to look at first. */
const URGENCY = { over: 2, near: 1, under: 0 };

type Props = {
  /** The month's. */
  expenses: Expense[];
  budgets: Budget[];
  /** All of the user's; `null` until they load. */
  categories: Category[] | null;
  /** The current month, as `YYYY-MM-01`. */
  month: string;
};

/**
 * Categories over their budget, then those close to it, then the month's largest, with what is left
 * of their budgets. Categories with a budget but nothing spent fill any rows left.
 */
export function TopCategories({ expenses, budgets, categories, month }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();

  const byCategory = new Map<string, { category: Category; spent: number }>();
  for (const { amount, category } of expenses) {
    const row = byCategory.get(category.id) ?? { category, spent: 0 };
    row.spent += amount;
    byCategory.set(category.id, row);
  }
  for (const category of categories ?? []) {
    const hasBudget = budgets.some(({ category_id }) => category_id === category.id);
    if (hasBudget && !byCategory.has(category.id)) {
      byCategory.set(category.id, { category, spent: 0 });
    }
  }
  const rows = [...byCategory.values()]
    .map((row) => {
      const limit = budgets.find(({ category_id }) => category_id === row.category.id)?.amount;
      const status = limit === undefined ? 'under' : getBudgetStatus(row.spent, limit);
      return { ...row, limit, status } as const;
    })
    .sort((a, b) => URGENCY[b.status] - URGENCY[a.status] || b.spent - a.spent)
    .slice(0, COUNT);

  return rows.map(({ category, spent, limit, status }) => {
    const amount = <ThemedText style={styles.amount}>{formatCurrency(spent)}</ThemedText>;

    return (
      <View key={category.id} style={styles.row}>
        <TouchableOpacity
          style={styles.main}
          onPress={() =>
            router.push({
              pathname: '/personal/category-expenses',
              params: { category: category.id, month },
            })
          }
          accessibilityRole="button"
          accessibilityLabel={`${category.name}, ${formatCurrency(spent)}${limit === undefined ? '' : `, ${describeBudget(spent, limit)}`}`}
          accessibilityHint="Shows this month's expenses in it"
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
                />
              </View>
            )}
          </View>
          {limit !== undefined && (
            <View style={styles.amounts}>
              {amount}
              <ThemedText
                style={[
                  styles.left,
                  status === 'near' && styles.near,
                  status === 'over' && styles.over,
                ]}
              >
                {describeBudget(spent, limit)}
              </ThemedText>
            </View>
          )}
        </TouchableOpacity>
        {limit === undefined && (
          <TouchableOpacity
            style={[styles.amounts, styles.setBudget]}
            onPress={() =>
              router.push({
                pathname: '/personal/set-budget',
                params: { month, category: category.id },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Set a budget for ${category.name}`}
          >
            {amount}
            <ThemedText style={[styles.left, styles.link]}>Set a budget</ThemedText>
          </TouchableOpacity>
        )}
      </View>
    );
  });
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      minHeight: 64,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    main: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 8,
    },
    info: {
      flex: 1,
      gap: 5,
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
    setBudget: {
      justifyContent: 'center',
      paddingLeft: 14,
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
    link: {
      fontWeight: '600',
      color: theme.accent,
    },
    near: {
      fontWeight: '600',
      color: theme.budgetNearText,
    },
    over: {
      fontWeight: '600',
      color: theme.error,
    },
  });
