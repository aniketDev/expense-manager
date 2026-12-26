import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseList } from '@/components/expense-list';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/Chip';
import { DateField } from '@/components/ui/DateField';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { CategoryIcon } from '@/components/category-icon';
import { Fonts, type Theme } from '@/constants/theme';
import { useCategories } from '@/hooks/use-categories';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useExpenseSearch } from '@/hooks/use-expense-search';
import { useTheme } from '@/hooks/use-theme';
import { addMonths, getCurrentMonth, parseDateString, toDateString } from '@/utils/date';

const PERIODS = [
  { id: 'any', label: 'Any time' },
  { id: 'month', label: 'This month' },
  { id: 'quarter', label: 'Last 3 months' },
  { id: 'year', label: 'This year' },
  { id: 'custom', label: 'Custom dates' },
] as const;

type Period = (typeof PERIODS)[number]['id'];

/** Where a preset period starts. Expenses cannot be in the future, so it needs no end. */
function getPeriodStart(period: Period) {
  const month = getCurrentMonth();
  switch (period) {
    case 'month':
      return month;
    case 'quarter':
      return addMonths(month, -2);
    case 'year':
      return `${month.slice(0, 4)}-01-01`;
    default:
      return null;
  }
}

export default function SearchExpenses() {
  const theme = useTheme();
  const styles = createStyles(theme);
  // Home opens this with a category and a period already chosen.
  const initial = useLocalSearchParams<{ category?: string; period?: string }>();
  const { categories } = useCategories();
  // The category it opened with comes first, so that its chip is in view.
  const chips = [...(categories ?? [])].sort(
    (a, b) => Number(b.id === initial.category) - Number(a.id === initial.category),
  );

  const [text, setText] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(initial.category ?? null);
  const [period, setPeriod] = useState<Period>(
    PERIODS.find(({ id }) => id === initial.period)?.id ?? 'any',
  );
  const [customFrom, setCustomFrom] = useState(() => parseDateString(getCurrentMonth()));
  const [customTo, setCustomTo] = useState(() => new Date());

  const searchText = useDebouncedValue(text.trim());
  const isCustom = period === 'custom';
  const { expenses, count, error, isLoading, hasMore, loadMore, reload } = useExpenseSearch({
    text: searchText,
    textCategoryIds: searchText
      ? (categories ?? [])
          .filter(({ name }) => name.toLowerCase().includes(searchText.toLowerCase()))
          .map(({ id }) => id)
      : [],
    categoryId,
    from: isCustom ? toDateString(customFrom) : getPeriodStart(period),
    to: isCustom ? toDateString(customTo) : null,
  });

  const hasFilters = text !== '' || categoryId !== null || period !== 'any';

  function clearFilters() {
    setText('');
    setCategoryId(null);
    setPeriod('any');
  }

  const summary = isLoading
    ? 'Searching…'
    : expenses
      ? `${count} ${count === 1 ? 'expense' : 'expenses'}`
      : '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Search" />

      <View style={styles.searchBox}>
        <Icon name="search" size={20} color={theme.textSecondary} />
        <TextInput
          style={styles.searchInput}
          accessibilityLabel="Search expenses"
          placeholder="Note or category"
          placeholderTextColor={theme.textSecondary}
          value={text}
          onChangeText={setText}
          maxLength={100}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>

      <ExpenseList
        expenses={expenses ?? []}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <View style={styles.filters}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.chipScroller}
              contentContainerStyle={styles.chips}
              accessibilityRole="radiogroup"
            >
              {PERIODS.map(({ id, label }) => (
                <Chip
                  key={id}
                  label={label}
                  isSelected={period === id}
                  onPress={() => setPeriod(id)}
                />
              ))}
            </ScrollView>

            {isCustom && (
              <View style={styles.dates}>
                <DateField
                  label="From"
                  value={customFrom}
                  onChange={setCustomFrom}
                  maximumDate={customTo}
                />
                <DateField
                  label="To"
                  value={customTo}
                  onChange={setCustomTo}
                  minimumDate={customFrom}
                  maximumDate={new Date()}
                />
              </View>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.chipScroller}
              contentContainerStyle={styles.chips}
              accessibilityRole="radiogroup"
            >
              <Chip
                label="All categories"
                isSelected={categoryId === null}
                onPress={() => setCategoryId(null)}
              />
              {chips.map(({ id, name, icon }) => (
                <Chip
                  key={id}
                  label={name}
                  icon={<CategoryIcon name={icon} size={24} />}
                  isSelected={categoryId === id}
                  onPress={() => setCategoryId(id)}
                />
              ))}
            </ScrollView>

            <View style={styles.summary}>
              <ThemedText style={styles.summaryText} accessibilityLiveRegion="polite">
                {summary}
              </ThemedText>
              {hasFilters && (
                <TouchableOpacity onPress={clearFilters} accessibilityRole="button" hitSlop={12}>
                  <ThemedText style={styles.action}>Clear filters</ThemedText>
                </TouchableOpacity>
              )}
            </View>

            {error && !isLoading && (
              <View style={styles.error}>
                <ThemedText style={styles.errorText}>Could not load expenses. {error}</ThemedText>
                <TouchableOpacity onPress={reload} accessibilityRole="button">
                  <ThemedText style={styles.retry}>Try again</ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={theme.accent} style={styles.empty} />
          ) : error ? undefined : (
            <ThemedText style={[styles.empty, styles.emptyText]}>
              {hasFilters ? 'No expenses match your search.' : 'You have no expenses yet.'}
            </ThemedText>
          )
        }
        ListFooterComponent={
          hasMore && !error ? (
            <ActivityIndicator color={theme.accent} style={styles.footer} />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      height: 52,
      marginHorizontal: 20,
      paddingHorizontal: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.backgroundSelected,
    },
    searchInput: {
      fontFamily: Fonts.body,
      flex: 1,
      height: '100%',
      fontSize: 16,
      color: theme.text,
    },
    filters: {
      gap: 12,
    },
    // Lets chips scroll to the screen edges, past the list's padding.
    chipScroller: {
      marginHorizontal: -20,
    },
    chips: {
      gap: 8,
      paddingHorizontal: 20,
    },
    dates: {
      gap: 8,
    },
    summary: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
    },
    summaryText: {
      fontSize: 14,
      color: theme.textSecondary,
    },
    action: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.secondary,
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
    },
    emptyText: {
      textAlign: 'center',
      color: theme.textSecondary,
    },
    footer: {
      marginTop: 24,
    },
  });
