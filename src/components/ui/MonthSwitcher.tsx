import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { addMonths, formatMonth, getCurrentMonth, parseDateString } from '@/utils/date';

type Props = {
  /** First day of the month (`YYYY-MM-01`). */
  month: string;
  onChange: (month: string) => void;
  /** Takes only the room it needs, for a header; leaves the year out if it is this year. */
  isCompact?: boolean;
};

/** Steps through months, stopping at the current one. */
export function MonthSwitcher({ month, onChange, isCompact = false }: Props) {
  const theme = useTheme();
  const isLatest = month >= getCurrentMonth();
  const isThisYear = month.slice(0, 4) === getCurrentMonth().slice(0, 4);
  const label = !isCompact
    ? formatMonth(month)
    : parseDateString(month).toLocaleDateString(
        undefined,
        isThisYear ? { month: 'long' } : { month: 'short', year: 'numeric' },
      );

  return (
    <View style={[styles.container, isCompact && styles.compact]}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => onChange(addMonths(month, -1))}
        accessibilityRole="button"
        accessibilityLabel="Previous month"
      >
        <MaterialIcons name="chevron-left" size={28} color={theme.text} />
      </TouchableOpacity>
      <ThemedText style={styles.label} accessibilityLiveRegion="polite">
        {label}
      </ThemedText>
      <TouchableOpacity
        style={[styles.button, isLatest && styles.disabled]}
        onPress={() => onChange(addMonths(month, 1))}
        disabled={isLatest}
        accessibilityRole="button"
        accessibilityLabel="Next month"
        accessibilityState={{ disabled: isLatest }}
      >
        <MaterialIcons name="chevron-right" size={28} color={theme.text} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  compact: {
    gap: 0,
  },
  button: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  label: {
    minWidth: 84,
    textAlign: 'center',
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
});
