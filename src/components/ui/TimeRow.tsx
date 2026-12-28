import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatTime } from '@/utils/date';

type Props = {
  label: string;
  /** Only its time is used. */
  value: Date;
  onChange: (date: Date) => void;
  isDisabled?: boolean;
};

/** A time in a list of settings: an inline picker on iOS, and the system dialog on Android. */
export function TimeRow({ label, value, onChange, isDisabled = false }: Props) {
  const theme = useTheme();

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.row}>
        <ThemedText style={styles.label}>{label}</ThemedText>
        <DateTimePicker
          accessibilityLabel={label}
          value={value}
          mode="time"
          display="compact"
          accentColor={theme.secondary}
          disabled={isDisabled}
          onValueChange={(_event, date) => onChange(date)}
        />
      </View>
    );
  }

  const time = formatTime(value);

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() =>
        DateTimePickerAndroid.open({
          value,
          mode: 'time',
          onValueChange: (_event, date) => onChange(date),
        })
      }
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${time}`}
    >
      <ThemedText style={styles.label}>{label}</ThemedText>
      <ThemedText style={[styles.value, { color: theme.accent }]}>{time}</ThemedText>
      <Icon name="chevron-right" size={18} strokeWidth={2.2} color={theme.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 64,
  },
  label: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
  value: {
    fontSize: 17,
    fontWeight: '700',
  },
});
