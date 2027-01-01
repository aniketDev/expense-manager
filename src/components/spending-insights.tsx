import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';

import { CategoryDonut } from '@/components/category-donut';
import { CategoryIcon } from '@/components/category-icon';
import { Icon } from '@/components/icon';
import { hasBudgetLine, MonthlyTrendChart } from '@/components/monthly-trend-chart';
import { useTabBarSpace } from '@/components/tab-bar';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { MonthSwitcher } from '@/components/ui/MonthSwitcher';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { getIconColor } from '@/constants/category-colors';
import { Fonts, type Theme } from '@/constants/theme';
import { useBudgets } from '@/hooks/use-budgets';
import type { GroupMember } from '@/hooks/use-groups';
import { useSpendingHistory } from '@/hooks/use-spending-history';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget } from '@/utils/budget';
import { addMonths, formatMonth, formatMonthRange, getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import {
  categoryBreakdown,
  compareWithPreviousMonth,
  formatShare,
  merchantBreakdown,
  paidByBreakdown,
  totalsByMonth,
} from '@/utils/insights';

const TREND_MONTHS = 6;
/** The ring shows this many categories and puts the rest together, to stay readable. */
const TOP_CATEGORIES = 5;
/** How many merchants to list before the rest are put together. */
const TOP_MERCHANTS = 5;
const OTHERS_ICON = 'ellipsis-horizontal';

type Budgets = { overall: number | null; byCategory: Map<string, number> };

type Props = {
  title: string;
  /** Shown as one of the app's tabs, so without a back button. */
  isTab?: boolean;
  /** Says what the month's total is, in place of "Spent". */
  totalLabel?: string;
  /**
   * Shows a group's spending, with who paid, instead of the user's personal spending. `budgets`
   * are its monthly budgets, if it has them.
   */
  group?: { id: string; members: GroupMember[]; userId: string; budgets?: Budgets };
};

/** A month's spending: where it went, how it compares and its trend. */
export function SpendingInsights({ title, isTab = false, totalLabel, group }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [month, setMonth] = useState(getCurrentMonth);
  // The chart ends at the current month until the user goes further back than it shows.
  const [chartEnd, setChartEnd] = useState(getCurrentMonth);
  const [showsOthers, setShowsOthers] = useState(false);
  const [showsMerchants, setShowsMerchants] = useState(false);
  // One extra month, so that the first month in the chart can be compared too.
  const { entries, error, reload } = useSpendingHistory(chartEnd, TREND_MONTHS + 1, group?.id);
  const { budgets: personalBudgets } = useBudgets(month);

  function changeMonth(next: string) {
    setMonth(next);
    const months = totalsByMonth([], chartEnd, TREND_MONTHS).map((row) => row.month);
    if (!months.includes(next)) setChartEnd(next);
  }

  const totals = entries ? totalsByMonth(entries, chartEnd, TREND_MONTHS + 1) : [];
  const index = totals.findIndex((row) => row.month === month);
  const total = totals[index]?.total ?? 0;
  const categories = entries ? categoryBreakdown(entries, month) : [];
  const payers = group && entries ? paidByBreakdown(entries, month) : [];

  // One leftover category gets its own slice, rather than being "1 other".
  const topCount = categories.length > TOP_CATEGORIES + 1 ? TOP_CATEGORIES : categories.length;
  const top = categories.slice(0, topCount);
  const others = categories.slice(topCount);
  const othersTotal = others.reduce((sum, row) => sum + row.total, 0);

  const merchants = entries ? merchantBreakdown(entries, month) : [];
  const merchantCount = merchants.length > TOP_MERCHANTS + 1 ? TOP_MERCHANTS : merchants.length;
  const otherMerchants = merchants.slice(merchantCount);

  const slices = top.map(({ category, share }) => ({
    key: category.id,
    share,
    color: getIconColor(category.icon, scheme),
  }));
  if (others.length > 0) {
    slices.push({
      key: 'others',
      share: othersTotal / total,
      color: getIconColor(OTHERS_ICON, scheme),
    });
  }

  const personalLimit = (categoryId: string | null) =>
    personalBudgets?.find((budget) => budget.category_id === categoryId)?.amount;
  const overallBudget = group ? (group.budgets?.overall ?? undefined) : personalLimit(null);
  const budgetFor = (categoryId: string) =>
    group ? group.budgets?.byCategory.get(categoryId) : personalLimit(categoryId);

  const memberOf = (memberId: string) => group?.members.find(({ id }) => id === memberId);
  const nameOf = (memberId: string) => {
    const member = memberOf(memberId);
    return member?.user_id === group?.userId ? 'You' : (member?.display_name ?? 'Former member');
  };

  function openCategory(category: string) {
    const params = { category, month };
    router.push(
      group
        ? { pathname: '/group/[id]/category-expenses', params: { id: group.id, ...params } }
        : { pathname: '/personal/category-expenses', params },
    );
  }

  const renderMerchant = ({ key, name, category, count, total }: (typeof merchants)[number]) => (
    <Row
      key={key}
      icon={<CategoryIcon name={category.icon} size={36} />}
      name={name}
      detail={`${count} ${count === 1 ? 'expense' : 'expenses'}`}
      amount={total}
      onPress={() => {
        const params = { merchant: name, icon: category.icon, month };
        router.push(
          group
            ? { pathname: '/group/[id]/merchant-expenses', params: { id: group.id, ...params } }
            : { pathname: '/personal/merchant-expenses', params },
        );
      }}
      hint="Shows the expenses"
    />
  );

  const renderCategory = ({ category, total: spent, share }: (typeof categories)[number]) => {
    const budget = budgetFor(category.id);
    return (
      <Row
        key={category.id}
        icon={<CategoryIcon name={category.icon} size={36} />}
        name={category.name}
        detail={budget ? describeBudget(spent, budget) : undefined}
        isWarning={!!budget && spent > budget}
        share={share}
        amount={spent}
        onPress={() => openCategory(category.id)}
        hint="Shows the expenses"
      />
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={title}
        isTab={isTab}
        rightContent={
          isTab ? <MonthSwitcher month={month} onChange={changeMonth} isCompact /> : undefined
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, isTab && { paddingBottom: tabBarSpace }]}
        showsVerticalScrollIndicator={false}
      >
        {!isTab && <MonthSwitcher month={month} onChange={changeMonth} />}

        {error && (
          <View style={styles.error}>
            <ThemedText style={styles.errorText}>
              Could not load {group ? 'the spending' : 'your spending'}. {error}
            </ThemedText>
            <TouchableOpacity onPress={reload} accessibilityRole="button">
              <ThemedText style={styles.retry}>Try again</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {!entries ? (
          !error && <ActivityIndicator color={theme.accent} style={styles.loading} />
        ) : (
          <>
            <CategoryDonut
              key={month}
              slices={slices}
              label={totalLabel ?? (month === getCurrentMonth() ? 'Spent so far' : 'Spent')}
              total={total}
              budget={overallBudget}
            />

            {/* Above the categories, so that it stays in place when choosing a month in it. */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <ThemedText style={styles.cardTitle} accessibilityRole="header">
                  {chartEnd === getCurrentMonth()
                    ? `Last ${TREND_MONTHS} months`
                    : formatMonthRange(addMonths(chartEnd, 1 - TREND_MONTHS), chartEnd)}
                </ThemedText>
                {hasBudgetLine(totals.slice(1), overallBudget) && (
                  <View style={styles.budgetKey}>
                    <Svg width={18} height={2}>
                      <Line
                        x1="0"
                        y1="1"
                        x2="18"
                        y2="1"
                        stroke={theme.warning}
                        strokeWidth={1.5}
                        strokeDasharray="4 3"
                      />
                    </Svg>
                    <ThemedText style={styles.budgetText}>
                      Budget {formatCurrency(overallBudget)}
                    </ThemedText>
                  </View>
                )}
              </View>
              <ThemedText style={styles.muted}>
                {categories.length === 0
                  ? `No expenses in ${formatMonth(month)}`
                  : compareWithPreviousMonth(entries, month)}
              </ThemedText>
              <MonthlyTrendChart
                data={totals.slice(1)}
                selected={month}
                onSelect={changeMonth}
                budget={overallBudget}
              />
            </View>

            {categories.length > 0 && (
              <View>
                {top.map(renderCategory)}
                {others.length > 0 && (
                  <Row
                    icon={<CategoryIcon name={OTHERS_ICON} size={36} />}
                    name={`${others.length} others`}
                    isExpanded={showsOthers}
                    share={othersTotal / total}
                    amount={othersTotal}
                    onPress={() => setShowsOthers(!showsOthers)}
                  />
                )}
                {showsOthers && <View style={styles.others}>{others.map(renderCategory)}</View>}
              </View>
            )}
            {group?.budgets &&
              (group.budgets.overall || group.budgets.byCategory.size > 0) &&
              month !== getCurrentMonth() && (
                <ThemedText style={styles.note}>
                  Past months are compared with the current budgets.
                </ThemedText>
              )}

            {merchants.length > 0 && (
              <View>
                <SectionHeader title="Merchants" />
                {merchants.slice(0, merchantCount).map(renderMerchant)}
                {otherMerchants.length > 0 && (
                  <Row
                    icon={<CategoryIcon name={OTHERS_ICON} size={36} />}
                    name={`${otherMerchants.length} others`}
                    isExpanded={showsMerchants}
                    amount={otherMerchants.reduce((sum, row) => sum + row.total, 0)}
                    onPress={() => setShowsMerchants(!showsMerchants)}
                  />
                )}
                {showsMerchants && (
                  <View style={styles.others}>{otherMerchants.map(renderMerchant)}</View>
                )}
              </View>
            )}

            {payers.length > 0 && (
              <View>
                <SectionHeader title="Paid by" />
                {payers.map(({ memberId, total: paid, share }) => (
                  <Row
                    key={memberId}
                    icon={
                      <Avatar
                        name={memberOf(memberId)?.display_name ?? nameOf(memberId)}
                        size={36}
                        isYou={nameOf(memberId) === 'You'}
                      />
                    }
                    name={nameOf(memberId)}
                    share={share}
                    amount={paid}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type RowProps = {
  icon: ReactNode;
  name: string;
  /** For a row that opens more rows below it. */
  isExpanded?: boolean;
  detail?: string;
  isWarning?: boolean;
  /** Its part of the month's total, when that is shown. */
  share?: number;
  amount: number;
  onPress?: () => void;
  /** What pressing the row does, for screen readers. */
  hint?: string;
};

/** One part of the month's spending, with its share. */
function Row({
  icon,
  name,
  isExpanded,
  detail,
  isWarning,
  share,
  amount,
  onPress,
  hint,
}: RowProps) {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={hint}
      accessibilityState={isExpanded === undefined ? undefined : { expanded: isExpanded }}
      accessibilityLabel={`${name}, ${formatCurrency(amount)}${share === undefined ? '' : `, ${formatShare(share)} of the month`}${detail ? `, ${detail}` : ''}`}
    >
      {icon}
      <View style={styles.info}>
        <View style={styles.nameLine}>
          <ThemedText style={styles.name} numberOfLines={1}>
            {name}
          </ThemedText>
          {isExpanded !== undefined && (
            <Icon
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={22}
              color={theme.textSecondary}
            />
          )}
        </View>
        {detail && (
          <ThemedText style={[styles.detail, isWarning && styles.over]}>{detail}</ThemedText>
        )}
      </View>
      {share !== undefined && <ThemedText style={styles.share}>{formatShare(share)}</ThemedText>}
      <ThemedText style={styles.amount}>{formatCurrency(amount)}</ThemedText>
    </TouchableOpacity>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
      gap: 12,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 58,
      paddingVertical: 6,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    info: {
      flex: 1,
    },
    nameLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    name: {
      flexShrink: 1,
      fontSize: 17,
      lineHeight: 23,
    },
    detail: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    over: {
      color: theme.error,
      fontWeight: '600',
    },
    share: {
      fontSize: 15,
      color: theme.textSecondary,
    },
    amount: {
      minWidth: 74,
      textAlign: 'right',
      fontSize: 17,
      fontWeight: '600',
    },
    others: {
      paddingLeft: 20,
    },
    card: {
      gap: 2,
      paddingHorizontal: 20,
      paddingVertical: 18,
      borderRadius: 26,
      backgroundColor: theme.backgroundCard,
    },
    cardHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      columnGap: 12,
    },
    budgetKey: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    budgetText: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '600',
      color: theme.warning,
    },
    cardTitle: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 30,
      fontWeight: '600',
    },
    muted: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.textSecondary,
    },
    note: {
      fontSize: 14,
      textAlign: 'center',
      color: theme.textSecondary,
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
