import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

const HEIGHT = 80;
/** A day this many times larger than the next is cut short, so that the others stay visible. */
const CUT_RATIO = 2.5;

type Props = {
  /** The current month's; `null` until they load. */
  expenses: Expense[] | null;
};

/** One bar for each day of the current month, drawn on Home's lavender card. */
export function DailySpendingChart({ expenses }: Props) {
  const theme = useTheme();
  const grow = useSharedValue(0);

  useEffect(() => {
    grow.set(withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) }));
  }, [grow]);

  const growing = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.get() }] }));

  const now = new Date();
  const today = now.getDate();
  // Spent on each day, starting with the 1st.
  const days = new Array<number>(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()).fill(
    0,
  );
  for (const { amount, expense_date } of expenses ?? []) {
    days[Number(expense_date.slice(8, 10)) - 1] += amount;
  }

  const [largest, second] = [...days].sort((a, b) => b - a);
  const isCut = second > 0 && largest > second * CUT_RATIO;
  const scale = isCut ? second * 1.35 : largest;
  const labels = [1, 8, 15, 22, days.length].filter(
    (day) => day === today || Math.abs(day - today) > 3,
  );
  if (!labels.includes(today)) labels.push(today);

  return (
    <View
      accessible
      accessibilityLabel={`Spending by day. Today, ${formatCurrency(days[today - 1])}. Highest day, ${formatCurrency(largest)}.`}
    >
      <Animated.View style={[styles.bars, growing]}>
        {days.map((amount, index) => {
          const day = index + 1;
          const isTall = isCut && amount > scale;
          const height = amount > 0 ? Math.max(Math.min(amount / scale, 1) * HEIGHT, 5) : 3;
          return (
            <View
              key={day}
              style={[
                styles.bar,
                {
                  height,
                  backgroundColor:
                    day === today ? theme.onHero : day > today ? theme.heroStub : theme.heroBar,
                },
              ]}
            >
              {isTall && <View style={[styles.cut, { backgroundColor: theme.hero }]} />}
            </View>
          );
        })}
      </Animated.View>
      <View style={styles.labels}>
        {labels.map((day) => (
          <View key={day} style={[styles.label, { left: `${((day - 0.5) / days.length) * 100}%` }]}>
            <ThemedText
              style={[
                styles.labelText,
                { color: theme.onHero },
                day === today && styles.todayText,
                // Keep the text inside the card at either end of the month.
                day === today && today < 3 && styles.nudgeRight,
                day === today && today > days.length - 2 && styles.nudgeLeft,
              ]}
            >
              {day === today ? 'Today' : day}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    transformOrigin: 'bottom',
  },
  bar: {
    flex: 1,
    borderRadius: 4,
  },
  cut: {
    position: 'absolute',
    top: 22,
    left: -2,
    right: -2,
    height: 3,
    transform: [{ rotate: '-18deg' }],
  },
  labels: {
    height: 20,
    marginTop: 6,
  },
  label: {
    position: 'absolute',
    width: 60,
    marginLeft: -30,
    alignItems: 'center',
  },
  labelText: {
    fontSize: 13,
    lineHeight: 18,
  },
  todayText: {
    fontWeight: '700',
  },
  nudgeRight: {
    transform: [{ translateX: 14 }],
  },
  nudgeLeft: {
    transform: [{ translateX: -14 }],
  },
});
