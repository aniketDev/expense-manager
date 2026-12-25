import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BudgetCard } from '@/components/budget-card';
import { DailySpendingChart } from '@/components/daily-spending-chart';
import { ExpenseRow } from '@/components/expense-row';
import { HomeGroups } from '@/components/home-groups';
import { useTabBarSpace } from '@/components/tab-bar';
import { ThemedText } from '@/components/themed-text';
import { TopCategories } from '@/components/top-categories';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Fonts, type Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBudgets } from '@/hooks/use-budgets';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { getCurrentMonth, parseDateString } from '@/utils/date';
import { initials } from '@/utils/group';

const RECENT_COUNT = 4;

export default function Dashboard() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const { session } = useAuthContext();
  const month = getCurrentMonth();
  const { expenses, total, error, reload } = useMonthlyExpenses();
  const { budgets } = useBudgets(month);

  const name: string | undefined = session?.user.user_metadata.display_name;
  const monthName = parseDateString(month).toLocaleDateString(undefined, { month: 'long' });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: tabBarSpace }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <ThemedText style={styles.title} accessibilityRole="header">
            {monthName}
          </ThemedText>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => router.push('/personal/search')}
            accessibilityRole="button"
            accessibilityLabel="Search expenses"
          >
            <MaterialIcons name="search" size={27} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerButton, styles.profile]}
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            {name ? (
              <ThemedText style={styles.initials}>{initials(name)}</ThemedText>
            ) : (
              <MaterialIcons name="person" size={24} color={theme.onSecondaryContainer} />
            )}
          </TouchableOpacity>
        </View>

        <BudgetCard
          expenses={expenses}
          total={total}
          budget={budgets?.find((budget) => !budget.category_id)?.amount}
          error={error}
          onPress={() => router.push('/personal/budgets')}
          pressHint="Opens your budgets"
        >
          <DailySpendingChart expenses={expenses} />
        </BudgetCard>

        {session && <HomeGroups />}

        {!expenses && error && (
          <TouchableOpacity onPress={reload} accessibilityRole="button" style={styles.retry}>
            <ThemedText style={styles.retryText}>Try again</ThemedText>
          </TouchableOpacity>
        )}

        {expenses?.length === 0 && (
          <View style={styles.empty}>
            <ThemedText style={styles.emptyTitle}>Nothing spent yet this month</ThemedText>
            <ThemedText style={styles.emptyText}>Tap + to add your first expense.</ThemedText>
          </View>
        )}

        {expenses && expenses.length > 0 && (
          <>
            <View>
              <SectionHeader
                title="Categories"
                onSeeAll={() => router.push('/personal/categories')}
              />
              <TopCategories expenses={expenses} budgets={budgets ?? []} />
            </View>
            <View>
              <SectionHeader title="Recent" onSeeAll={() => router.navigate('/expenses')} />
              {expenses.slice(0, RECENT_COUNT).map((expense) => (
                <View key={expense.id} style={styles.divider}>
                  <ExpenseRow expense={expense} showDay />
                </View>
              ))}
            </View>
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
    container: {
      paddingHorizontal: 20,
      paddingTop: 8,
      gap: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginBottom: -4,
    },
    title: {
      flex: 1,
      fontFamily: Fonts.heading,
      fontSize: 28,
      lineHeight: 40,
      fontWeight: '700',
    },
    headerButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
    },
    profile: {
      backgroundColor: theme.secondaryContainer,
    },
    initials: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.onSecondaryContainer,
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
