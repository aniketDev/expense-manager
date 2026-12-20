import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Theme } from '@/constants/theme';
import { useCategories } from '@/hooks/use-categories';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

export default function Categories() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { categories, error: categoriesError, reload: reloadCategories } = useCategories();
  const { expenses, error: expensesError, reload: reloadExpenses } = useMonthlyExpenses();
  const error = categoriesError ?? expensesError;

  const totals = new Map<string, number>();
  for (const { amount, category } of expenses ?? []) {
    totals.set(category.id, (totals.get(category.id) ?? 0) + amount);
  }

  function handleRetry() {
    reloadCategories();
    reloadExpenses();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Categories"
        rightIcon="add"
        onRightPress={() => router.push('/personal/add-category')}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {error && (
          <View style={styles.error}>
            <ThemedText style={styles.errorText}>Could not load everything. {error}</ThemedText>
            <TouchableOpacity onPress={handleRetry} accessibilityRole="button">
              <ThemedText style={styles.retry}>Try again</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {categories ? (
          <>
            <ThemedText style={styles.caption}>Spent this month</ThemedText>
            {categories.map(({ id, name, icon, color }) => (
              <TouchableOpacity
                key={id}
                style={styles.row}
                onPress={() => router.push(`/personal/category/${id}`)}
                accessibilityRole="button"
                accessibilityHint="Edit or delete this category"
              >
                <View style={[styles.icon, { backgroundColor: color + '33' }]}>
                  <MaterialIcons name={getCategoryIcon(icon)} size={22} color={theme.text} />
                </View>
                <ThemedText style={styles.name} numberOfLines={1}>
                  {name}
                </ThemedText>
                <ThemedText style={styles.total}>
                  {expenses ? formatCurrency(totals.get(id) ?? 0) : '—'}
                </ThemedText>
              </TouchableOpacity>
            ))}
            {categories.length === 0 && (
              <ThemedText style={styles.empty}>
                You have no categories. Add one to start recording expenses.
              </ThemedText>
            )}
          </>
        ) : (
          !error && <ActivityIndicator color={theme.primary} style={styles.loading} />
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
    caption: {
      fontSize: 14,
      fontWeight: '600',
      textAlign: 'right',
      color: theme.textSecondary,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      padding: 12,
      paddingRight: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    name: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
    },
    total: {
      fontSize: 16,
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
    empty: {
      marginTop: 48,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    loading: {
      marginTop: 48,
    },
  });
