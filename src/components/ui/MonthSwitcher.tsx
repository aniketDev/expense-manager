import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/components/icon';
import { MonthPicker } from '@/components/month-picker';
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

/** Steps through months, stopping at the current one. Pressing the name shows a year's months. */
export function MonthSwitcher({ month, onChange, isCompact = false }: Props) {
  const theme = useTheme();
  const [isChoosing, setIsChoosing] = useState(false);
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
        <Icon name="chevron-left" size={28} color={theme.text} />
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.name}
        onPress={() => setIsChoosing(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Choose a month"
        accessibilityLiveRegion="polite"
      >
        <ThemedText style={styles.label}>{label}</ThemedText>
        <Icon name="chevron-down" size={18} strokeWidth={2.2} color={theme.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.button, isLatest && styles.disabled]}
        onPress={() => onChange(addMonths(month, 1))}
        disabled={isLatest}
        accessibilityRole="button"
        accessibilityLabel="Next month"
        accessibilityState={{ disabled: isLatest }}
      >
        <Icon name="chevron-right" size={28} color={theme.text} />
      </TouchableOpacity>

      {isChoosing && (
        <MonthPicker
          month={month}
          onChoose={(next) => {
            setIsChoosing(false);
            if (next !== month) onChange(next);
          }}
          onClose={() => setIsChoosing(false)}
        />
      )}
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
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 84,
    minHeight: 44,
  },
  label: {
    textAlign: 'center',
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
});
