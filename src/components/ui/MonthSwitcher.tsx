import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { addMonths, formatMonth, getCurrentMonth } from '@/utils/date';

type Props = {
  /** First day of the month (`YYYY-MM-01`). */
  month: string;
  onChange: (month: string) => void;
};

/** Steps through months, stopping at the current one. */
export function MonthSwitcher({ month, onChange }: Props) {
  const theme = useTheme();
  const isLatest = month >= getCurrentMonth();
  const buttonStyle = [styles.button, { backgroundColor: theme.surfaceContainer }];

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={buttonStyle}
        onPress={() => onChange(addMonths(month, -1))}
        accessibilityRole="button"
        accessibilityLabel="Previous month"
      >
        <MaterialIcons name="chevron-left" size={24} color={theme.text} />
      </TouchableOpacity>
      <ThemedText style={styles.label} accessibilityLiveRegion="polite">
        {formatMonth(month)}
      </ThemedText>
      <TouchableOpacity
        style={[buttonStyle, isLatest && styles.disabled]}
        onPress={() => onChange(addMonths(month, 1))}
        disabled={isLatest}
        accessibilityRole="button"
        accessibilityLabel="Next month"
        accessibilityState={{ disabled: isLatest }}
      >
        <MaterialIcons name="chevron-right" size={24} color={theme.text} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
});
