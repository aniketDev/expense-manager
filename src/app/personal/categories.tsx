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
import { REORDER_ROW_HEIGHT, ReorderableList } from '@/components/ui/ReorderableList';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useCategories, type Category } from '@/hooks/use-categories';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { saveCategoryOrder } from '@/utils/category-order';
import { formatCurrency } from '@/utils/format';

export default function Categories() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const {
    categories,
    error: categoriesError,
    reload: reloadCategories,
    setCategories,
  } = useCategories();
  const [isReordering, setIsReordering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const { expenses, error: expensesError, reload: reloadExpenses } = useMonthlyExpenses();
  const error = categoriesError ?? expensesError;

  const totals = new Map<string, number>();
  for (const { amount, category } of expenses ?? []) {
    totals.set(category.id, (totals.get(category.id) ?? 0) + amount);
  }

  async function handleReorder(previous: Category[], next: Category[]) {
    if (!session) return;
    setCategories(next);
    const { error } = await saveCategoryOrder(session.user.id, next);
    if (error) {
      setCategories(previous);
      Alert.alert('Could not save the new order', error.message);
    }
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

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDragging}
      >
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
            <View style={styles.toolbar}>
              {categories.length > 1 && (
                <TouchableOpacity
                  onPress={() => setIsReordering(!isReordering)}
                  accessibilityRole="button"
                  hitSlop={12}
                >
                  <ThemedText style={styles.action}>{isReordering ? 'Done' : 'Reorder'}</ThemedText>
                </TouchableOpacity>
              )}
              <ThemedText style={styles.caption}>
                {isReordering ? 'Drag to set the order' : 'Spent this month'}
              </ThemedText>
            </View>
            {isReordering ? (
              <ReorderableList
                items={categories}
                getLabel={({ name }) => name}
                onReorder={(next) => handleReorder(categories, next)}
                onDragActiveChange={setIsDragging}
                renderItem={({ name, icon, color }) => (
                  <View style={[styles.row, styles.reorderRow]}>
                    <View style={[styles.icon, { backgroundColor: color + '33' }]}>
                      <MaterialIcons name={getCategoryIcon(icon)} size={22} color={theme.text} />
                    </View>
                    <ThemedText style={styles.name} numberOfLines={1}>
                      {name}
                    </ThemedText>
                  </View>
                )}
              />
            ) : (
              categories.map(({ id, name, icon, color }) => (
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
              ))
            )}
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
    toolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    action: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.secondary,
    },
    caption: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      textAlign: 'right',
      color: theme.textSecondary,
    },
    reorderRow: {
      height: REORDER_ROW_HEIGHT,
      // Room for the drag handle.
      paddingRight: 56,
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
