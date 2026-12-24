import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { ProgressBar } from '@/components/ui/ProgressBar';
import { REORDER_ROW_HEIGHT, ReorderableList } from '@/components/ui/ReorderableList';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Theme } from '@/constants/theme';
import { useGroupCategories, type GroupCategory } from '@/hooks/use-group-categories';
import { useGroupActivity } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useTheme } from '@/hooks/use-theme';
import { saveGroupCategoryOrder } from '@/utils/category-order';
import { formatCurrency } from '@/utils/format';
import { spentByCategory, spentLabel } from '@/utils/group-spending';

export default function GroupCategories() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const styles = createStyles(theme);
  const { group } = useGroup(id);
  const { categories, error, reload, setCategories } = useGroupCategories(id);
  const { activity, error: activityError, reload: reloadActivity } = useGroupActivity(id);
  const [isReordering, setIsReordering] = useState(false);
  useLiveReload(
    `categories:${id}`,
    [
      { table: 'group_categories', filter: `group_id=eq.${id}` },
      { table: 'group_expenses', filter: `group_id=eq.${id}` },
    ],
    () => {
      reload();
      reloadActivity();
    },
  );
  const [isDragging, setIsDragging] = useState(false);

  const period = group?.budget_period ?? 'monthly';
  const spent = activity ? spentByCategory(period, activity.expenses) : null;

  async function handleReorder(previous: GroupCategory[], next: GroupCategory[]) {
    setCategories(next);
    const { error } = await saveGroupCategoryOrder(id, next);
    if (error) {
      setCategories(previous);
      Alert.alert('Could not save the new order', error.message);
    }
  }

  const loadError = error ?? activityError;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Categories & Budgets"
        rightIcon="add"
        rightLabel="Add category"
        onRightPress={() => router.push(`/group/${id}/add-category`)}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDragging}
      >
        {loadError && (
          <TouchableOpacity
            style={styles.error}
            onPress={() => {
              reload();
              reloadActivity();
            }}
            accessibilityRole="button"
          >
            <ThemedText style={styles.errorText}>
              Could not load everything. {loadError} Tap to try again.
            </ThemedText>
          </TouchableOpacity>
        )}

        {!categories ? (
          !error && <ActivityIndicator style={styles.loading} color={theme.primary} />
        ) : (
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
                {isReordering ? 'Drag to set the order' : spentLabel(period)}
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
              categories.map(({ id: categoryId, name, icon, color, budget_amount }) => {
                const amount = spent?.get(categoryId) ?? 0;
                const isOver = !!budget_amount && amount > budget_amount;
                return (
                  <TouchableOpacity
                    key={categoryId}
                    style={styles.row}
                    onPress={() => router.push(`/group/${id}/category/${categoryId}`)}
                    accessibilityRole="button"
                    accessibilityHint="Edit, set a budget for, or delete this category"
                  >
                    <View style={[styles.icon, { backgroundColor: color + '33' }]}>
                      <MaterialIcons name={getCategoryIcon(icon)} size={22} color={theme.text} />
                    </View>
                    <View style={styles.details}>
                      <View style={styles.line}>
                        <ThemedText style={styles.name} numberOfLines={1}>
                          {name}
                        </ThemedText>
                        <ThemedText style={styles.total}>
                          {spent ? formatCurrency(amount) : '—'}
                        </ThemedText>
                      </View>
                      {budget_amount ? (
                        <>
                          <ProgressBar
                            percent={(amount / budget_amount) * 100}
                            color={isOver ? theme.error : theme.progressFillGroup}
                            trackColor={theme.progressBackgroundGroup}
                          />
                          <ThemedText style={[styles.budget, isOver && styles.over]}>
                            {isOver
                              ? `${formatCurrency(amount - budget_amount)} over a budget of ${formatCurrency(budget_amount, 0)}`
                              : `${formatCurrency(budget_amount - amount)} left of ${formatCurrency(budget_amount, 0)}`}
                          </ThemedText>
                        </>
                      ) : (
                        <ThemedText style={styles.budget}>No budget</ThemedText>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            {categories.length === 0 && (
              <ThemedText style={styles.empty}>
                This group has no categories. Add one to start adding expenses.
              </ThemedText>
            )}
            <ThemedText style={styles.note}>
              {period === 'monthly'
                ? 'Category budgets are monthly, like the group budget.'
                : 'Category budgets are totals for the whole group, like the group budget.'}
            </ThemedText>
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
    details: {
      flex: 1,
      gap: 6,
    },
    line: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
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
    budget: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    over: {
      color: theme.error,
      fontWeight: '600',
    },
    error: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: theme.errorContainer,
    },
    errorText: {
      fontSize: 14,
      color: theme.onErrorContainer,
    },
    empty: {
      marginTop: 24,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    note: {
      marginTop: 8,
      fontSize: 13,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    loading: {
      marginTop: 48,
    },
  });
