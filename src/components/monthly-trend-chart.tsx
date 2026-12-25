import { useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, parseDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const PLOT_HEIGHT = 110;
/** Room above the tallest bar for the budget's label. */
const HEADROOM = 22;
/** A budget this many times the largest month isn't drawn, since the bars would be tiny. */
const BUDGET_LIMIT = 2.5;

type Props = {
  data: { month: string; total: number }[];
  /** The month drawn in full colour. */
  selected: string;
  onSelect: (month: string) => void;
  /** The selected month's budget, drawn as a line. */
  budget?: number;
};

/** One column per month. Tapping a column selects its month. */
export function MonthlyTrendChart({ data, selected, onSelect, budget }: Props) {
  const theme = useTheme();
  const grow = useSharedValue(0);

  useEffect(() => {
    grow.set(withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }));
  }, [grow]);

  const growing = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.get() }] }));

  const largest = Math.max(...data.map(({ total }) => total));
  const hasLine = !!budget && largest > 0 && budget <= largest * BUDGET_LIMIT;
  const max = hasLine ? Math.max(largest, budget) : largest;

  return (
    <View style={styles.chart}>
      {data.map(({ month, total }) => {
        const isSelected = month === selected;
        // Keep a sliver for months with spending, so they never look empty.
        const height = max > 0 && total > 0 ? Math.max((total / max) * PLOT_HEIGHT, 4) : 0;

        return (
          <TouchableOpacity
            key={month}
            style={styles.column}
            onPress={() => onSelect(month)}
            accessibilityRole="button"
            accessibilityLabel={`${formatMonth(month)}, ${formatCurrency(total)}`}
            accessibilityState={{ selected: isSelected }}
          >
            <View style={styles.plot}>
              <Animated.View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: isSelected ? theme.budgetUnder : theme.surfaceContainerHighest,
                  },
                  growing,
                ]}
              />
            </View>
            <ThemedText
              style={[
                styles.label,
                { color: isSelected ? theme.text : theme.textSecondary },
                isSelected && styles.selectedLabel,
              ]}
            >
              {parseDateString(month).toLocaleDateString(undefined, { month: 'short' })}
            </ThemedText>
          </TouchableOpacity>
        );
      })}

      {hasLine && (
        <View
          style={[styles.budget, { top: HEADROOM + (1 - budget / max) * PLOT_HEIGHT - 20 }]}
          pointerEvents="none"
        >
          <ThemedText
            style={[
              styles.budgetLabel,
              { color: theme.warning, backgroundColor: theme.backgroundCard },
            ]}
          >
            Budget {formatCurrency(budget)}
          </ThemedText>
          <Svg width="100%" height={2}>
            <Line
              x1="0"
              y1="1"
              x2="100%"
              y2="1"
              stroke={theme.warning}
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  plot: {
    height: PLOT_HEIGHT + HEADROOM,
    justifyContent: 'flex-end',
  },
  bar: {
    width: 30,
    borderRadius: 9,
    transformOrigin: 'bottom',
  },
  label: {
    fontSize: 14,
    lineHeight: 18,
  },
  selectedLabel: {
    fontWeight: '700',
  },
  budget: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  budgetLabel: {
    alignSelf: 'flex-end',
    paddingLeft: 6,
    marginBottom: 2,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
  },
});
