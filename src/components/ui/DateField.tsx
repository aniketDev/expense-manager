import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, toDateString } from '@/utils/date';

type Props = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Only the date, without the label or a box, for a form's pastel header. */
  isCompact?: boolean;
};

/** Date row: an inline compact picker on iOS, and the system dialog on Android. */
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  isCompact = false,
}: Props) {
  const theme = useTheme();
  const rowStyle = isCompact
    ? styles.compact
    : [
        styles.row,
        { backgroundColor: theme.backgroundCard, borderColor: theme.surfaceContainerHigh },
      ];
  const color = isCompact ? theme.onHero : theme.textSecondary;
  const content = (
    <>
      <Icon name="calendar" size={isCompact ? 18 : 20} color={color} />
      {!isCompact && <ThemedText style={styles.label}>{label}</ThemedText>}
    </>
  );

  if (Platform.OS === 'ios') {
    return (
      <View style={rowStyle}>
        {!isCompact && content}
        <DateTimePicker
          accessibilityLabel={label}
          value={value}
          mode="date"
          display="compact"
          accentColor={theme.secondary}
          themeVariant={isCompact ? 'light' : undefined}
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
      <ThemedText style={[styles.value, isCompact && [styles.compactValue, { color }]]}>
        {dayLabel}
      </ThemedText>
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
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  label: {
    flex: 1,
    fontSize: 15,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
  },
  compactValue: {
    fontSize: 16,
    fontWeight: '700',
  },
});
