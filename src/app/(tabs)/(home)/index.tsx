import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BudgetCard } from '@/components/budget-card';
import { CopyBudgets } from '@/components/copy-budgets';
import { DailySpendingChart } from '@/components/daily-spending-chart';
import { ExpenseRow } from '@/components/expense-row';
import { HomeGroups } from '@/components/home-groups';
import { useTabBarSpace } from '@/components/tab-bar';
import { ThemedText } from '@/components/themed-text';
import { TopCategories } from '@/components/top-categories';
import { BirdAvatar } from '@/components/ui/BirdAvatar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Fonts, type Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBudgets } from '@/hooks/use-budgets';
import { useCategories } from '@/hooks/use-categories';
import { useGroups } from '@/hooks/use-groups';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { getCurrentMonth, parseDateString, toDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const RECENT_COUNT = 3;

export default function Dashboard() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const { session } = useAuthContext();
  const month = getCurrentMonth();
  const { expenses, total, error, reload } = useMonthlyExpenses();
  const { budgets, reload: reloadBudgets } = useBudgets(month);
  const { categories } = useCategories();
  const { groups, error: groupsError, reload: reloadGroups } = useGroups();

  // Group expenses aren't counted on Home, which only needs saying to people in groups.
  const isInGroups = !!groups?.length;
  const hasExpenses = !!expenses?.length;
  const hasCategoryBudgets = !!budgets?.some(({ category_id }) => category_id);

  const now = new Date();
  const today = toDateString(now);
  const spentToday =
    expenses?.reduce(
      (sum, { amount, expense_date }) => (expense_date === today ? sum + amount : sum),
      0,
    ) ?? null;
  const monthName = parseDateString(month).toLocaleDateString(undefined, { month: 'long' });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: tabBarSpace }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.today}>
            <ThemedText style={styles.date}>
              {now.toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </ThemedText>
            <ThemedText
              style={styles.title}
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {spentToday === null
                ? 'Today'
                : spentToday > 0
                  ? `${formatCurrency(spentToday)} ${isInGroups ? 'personal ' : ''}today`
                  : isInGroups
                    ? 'No personal spending today'
                    : 'Nothing spent today'}
            </ThemedText>
          </View>
          <TouchableOpacity
            style={styles.profile}
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <BirdAvatar size={48} />
          </TouchableOpacity>
        </View>

        <BudgetCard
          expenses={expenses}
          total={total}
          budget={budgets?.find((budget) => !budget.category_id)?.amount}
          error={error}
          spentLabel={isInGroups ? `Personal spending in ${monthName}` : `Spent in ${monthName}`}
          leftLabel={
            isInGroups ? `Personal budget left in ${monthName}` : `Left to spend in ${monthName}`
          }
          overLabel={isInGroups ? 'Over personal budget by' : undefined}
          onPress={() => router.push('/personal/budgets')}
          pressHint="Opens your budgets"
          hasArrow
        >
          <DailySpendingChart expenses={expenses} />
        </BudgetCard>
        <CopyBudgets month={month} budgets={budgets} onCopied={reloadBudgets} />

        {session && <HomeGroups groups={groups} error={groupsError} reload={reloadGroups} />}

        {!expenses && error && (
          <TouchableOpacity onPress={reload} accessibilityRole="button" style={styles.retry}>
            <ThemedText style={styles.retryText}>Try again</ThemedText>
          </TouchableOpacity>
        )}

        {expenses && (hasExpenses || (categories && hasCategoryBudgets)) && (
          <View>
            <SectionHeader
              title="Categories"
              // Insights lists every category with spending; without any, the budgets say more.
              onSeeAll={() =>
                hasExpenses ? router.navigate('/insights') : router.push('/personal/budgets')
              }
            />
            <TopCategories
              expenses={expenses}
              budgets={budgets ?? []}
              categories={categories}
              month={month}
            />
          </View>
        )}

        {expenses && !hasExpenses && (
          <View style={styles.empty}>
            <ThemedText style={styles.emptyTitle}>Nothing spent yet this month</ThemedText>
            <ThemedText style={styles.emptyText}>Tap + to add your first expense.</ThemedText>
          </View>
        )}

        {expenses && hasExpenses && (
          <View>
            <SectionHeader
              title={isInGroups ? 'Recent personal expenses' : 'Recent'}
              onSeeAll={() => router.navigate('/expenses')}
            />
            {expenses.slice(0, RECENT_COUNT).map((expense) => (
              <View key={expense.id} style={styles.divider}>
                <ExpenseRow expense={expense} showDay />
              </View>
            ))}
          </View>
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
    container: {
      paddingHorizontal: 20,
      paddingTop: 8,
      gap: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    today: {
      flex: 1,
    },
    date: {
      fontSize: 16,
      lineHeight: 22,
      color: theme.textSecondary,
    },
    title: {
      fontFamily: Fonts.heading,
      fontSize: 28,
      lineHeight: 40,
      fontWeight: '700',
    },
    profile: {
      width: 54,
      height: 54,
      borderRadius: 27,
      borderWidth: 3,
      justifyContent: 'center',
      alignItems: 'center',
      borderColor: theme.hero,
    },
    divider: {
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    retry: {
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryText: {
      fontWeight: '700',
      color: theme.accent,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: 32,
      gap: 4,
    },
    emptyTitle: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 30,
      fontWeight: '600',
    },
    emptyText: {
      color: theme.textSecondary,
    },
  });
