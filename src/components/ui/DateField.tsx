import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, toDateString } from '@/utils/date';

type Props = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

/** Date row: an inline compact picker on iOS, and the system dialog on Android. */
export function DateField({ label, value, onChange, minimumDate, maximumDate }: Props) {
  const theme = useTheme();
  const rowStyle = [
    styles.row,
    { backgroundColor: theme.backgroundCard, borderColor: theme.surfaceContainerHigh },
  ];
  const content = (
    <>
      <MaterialIcons name="calendar-today" size={20} color={theme.textSecondary} />
      <ThemedText style={styles.label}>{label}</ThemedText>
    </>
  );

  if (Platform.OS === 'ios') {
    return (
      <View style={rowStyle}>
        {content}
        <DateTimePicker
          accessibilityLabel={label}
          value={value}
          mode="date"
          display="compact"
          accentColor={theme.secondary}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_event, date) => onChange(date)}
        />
      </View>
    );
  }

  const dayLabel = formatDayLabel(toDateString(value));

  return (
    <TouchableOpacity
      style={rowStyle}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${dayLabel}`}
      onPress={() =>
        DateTimePickerAndroid.open({
          value,
          mode: 'date',
          minimumDate,
          maximumDate,
          onValueChange: (_event, date) => onChange(date),
        })
      }
    >
      {content}
      <ThemedText style={styles.value}>{dayLabel}</ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  label: {
    flex: 1,
    fontSize: 15,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
  },
});
