import type { ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BudgetBird, getBirdState } from '@/components/budget-bird';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

type Props = {
  /** The expenses counted; `null` until they load. */
  expenses: unknown[] | null;
  total: number;
  /** The overall budget, if there is one. */
  budget: number | undefined;
  error: string | null;
  /** Says what `total` is, when there is no budget. */
  spentLabel?: string;
  /** Says what is left of the budget. */
  leftLabel?: string;
  /** Says how far over the budget it is. */
  overLabel?: string;
  /** What is planned and not yet paid. Only said: it isn't taken from what is left. */
  due?: number;
  /** Leave out for people who can't change the budget. */
  onPress?: () => void;
  /** What pressing the card does, for screen readers. */
  pressHint?: string;
  /** Shows an arrow beside the budget, when nothing else says the card can be pressed. */
  hasArrow?: boolean;
  /** Shown below the amounts. */
  children?: ReactNode;
};

/** The lavender card with what is left of a budget, and the bird. */
export function BudgetCard({
  expenses,
  total,
  budget,
  error,
  spentLabel = 'Spent this month',
  leftLabel = 'Left to spend',
  overLabel = 'Over budget by',
  due = 0,
  onPress,
  pressHint,
  hasArrow = false,
  children,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);

  const isOver = budget !== undefined && total > budget;
  const title = budget === undefined ? spentLabel : isOver ? overLabel : leftLabel;
  const amount = budget === undefined ? total : Math.abs(budget - total);
  const detail = !expenses
    ? error
      ? 'Could not load your expenses'
      : 'Loading…'
    : budget === undefined
      ? onPress
        ? 'Set a budget'
        : ''
      : `${isOver ? 'Budget' : 'of'} ${formatCurrency(budget)}`;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={onPress}
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={pressHint}
    >
      <View style={styles.ground}>
        <Svg width="100%" height="100%" viewBox="0 0 350 48" preserveAspectRatio="none">
          <Path d="M0 22c70-24 130-14 190 0s110 8 160-10v36H0z" fill={theme.heroDeep} />
        </Svg>
      </View>
      <View style={styles.bird}>
        <BudgetBird
          {...getBirdState(expenses && (expenses.length ? total : 0), budget)}
          hopKey={expenses?.length ?? 0}
        />
      </View>

      <View style={styles.text}>
        <ThemedText style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </ThemedText>
        <ThemedText style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
          {expenses ? formatCurrency(amount) : '—'}
        </ThemedText>
        <View style={styles.detailRow}>
          <ThemedText style={[styles.detail, budget === undefined && expenses && styles.link]}>
            {detail}
          </ThemedText>
          {hasArrow && expenses && budget !== undefined && (
            <Icon name="chevron-right" size={18} strokeWidth={2.4} color={theme.onHero} />
          )}
        </View>
        {due > 0 && (
          <ThemedText style={styles.detail}>{formatCurrency(due)} still due this month</ThemedText>
        )}
      </View>
      {children}
    </TouchableOpacity>
  );
}

type ProgressProps = { spent: number; budget: number; canChange: boolean };

/** How much of the budget is used, for inside a `BudgetCard`. */
export function BudgetProgress({ spent, budget, canChange }: ProgressProps) {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.progress}>
      <ProgressBar
        percent={(spent / budget) * 100}
        height={12}
        color={theme.heroBar}
        trackColor={theme.progressBackground}
      />
      <View style={styles.progressText}>
        <ThemedText style={styles.detail}>{formatCurrency(spent)} spent</ThemedText>
        {canChange && <ThemedText style={[styles.detail, styles.link]}>Change</ThemedText>}
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      padding: 20,
      paddingBottom: 12,
      gap: 18,
      borderRadius: 26,
      overflow: 'hidden',
      backgroundColor: theme.hero,
    },
    ground: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 48,
    },
    bird: {
      position: 'absolute',
      top: 10,
      right: 0,
    },
    text: {
      // Leaves the right side to the bird.
      marginRight: 128,
    },
    title: {
      // The bird is lower than this line, so it can be longer than the rest.
      marginRight: -56,
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '600',
      color: theme.onHero,
    },
    amount: {
      fontFamily: Fonts.heading,
      fontSize: 46,
      lineHeight: 58,
      fontWeight: '700',
      color: theme.onHero,
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    detail: {
      fontSize: 15,
      lineHeight: 21,
      fontWeight: '600',
      color: theme.onHero,
    },
    progress: {
      gap: 8,
      paddingBottom: 6,
    },
    progressText: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    link: {
      textDecorationLine: 'underline',
    },
  });
