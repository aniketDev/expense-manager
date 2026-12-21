import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, parseDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const PLOT_HEIGHT = 120;

type Props = {
  data: { month: string; total: number }[];
  /** The month drawn in full colour, with its total shown. */
  selected: string;
  onSelect: (month: string) => void;
};

/** One column per month. Tapping a column selects its month. */
export function MonthlyTrendChart({ data, selected, onSelect }: Props) {
  const theme = useTheme();
  const max = Math.max(...data.map(({ total }) => total));

  return (
    <View style={styles.chart}>
      {data.map(({ month, total }) => {
        const isSelected = month === selected;
        // Keep a sliver for months with spending, so they never look empty.
        const height = max > 0 && total > 0 ? Math.max((total / max) * PLOT_HEIGHT, 3) : 0;

        return (
          <TouchableOpacity
            key={month}
            style={styles.column}
            onPress={() => onSelect(month)}
            accessibilityRole="button"
            accessibilityLabel={`${formatMonth(month)}, ${formatCurrency(total)}`}
            accessibilityState={{ selected: isSelected }}
          >
            <ThemedText style={[styles.value, { opacity: isSelected ? 1 : 0 }]} numberOfLines={1}>
              {formatCurrency(total, 0)}
            </ThemedText>
            <View style={styles.plot}>
              <View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: isSelected ? theme.secondary : theme.surfaceContainerHighest,
                  },
                ]}
              />
            </View>
            <View style={[styles.baseline, { backgroundColor: theme.border }]} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    gap: 2,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  value: {
    fontSize: 11,
    fontWeight: '700',
  },
  plot: {
    height: PLOT_HEIGHT,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '70%',
    maxWidth: 32,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  baseline: {
    height: 1,
    width: '100%',
  },
  label: {
    fontSize: 12,
  },
  selectedLabel: {
    fontWeight: '700',
  },
});
