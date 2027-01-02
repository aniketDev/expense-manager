import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  /** As typed, so that it can be empty for a moment. */
  value: string;
  onChange: (value: string) => void;
  max: number;
};

/** A whole number from 1, to type or to change with − and +. */
export function CountField({ label, value, onChange, max }: Props) {
  const theme = useTheme();
  const count = Number(value) || 0;

  const renderStep = (icon: 'add' | 'remove', next: number) => {
    const isOff = next < 1 || next > max;
    return (
      <TouchableOpacity
        style={[styles.step, { backgroundColor: theme.surfaceContainerHigh }, isOff && styles.off]}
        onPress={() => onChange(String(next))}
        disabled={isOff}
        accessibilityRole="button"
        accessibilityLabel={icon === 'add' ? 'One more' : 'One less'}
        accessibilityState={{ disabled: isOff }}
      >
        <Icon name={icon} size={20} color={theme.text} />
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: theme.backgroundCard, borderColor: theme.surfaceContainerHigh },
      ]}
    >
      <ThemedText style={styles.label}>{label}</ThemedText>
      {renderStep('remove', count - 1)}
      <TextInput
        style={[styles.input, { color: theme.text }]}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={String(max).length}
        selectTextOnFocus
        accessibilityLabel={label}
        cursorColor={theme.accent}
        selectionColor={theme.accent}
      />
      {renderStep('add', count + 1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  label: {
    flex: 1,
    fontSize: 15,
  },
  step: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  off: {
    opacity: 0.4,
  },
  input: {
    minWidth: 52,
    minHeight: 44,
    paddingVertical: 0,
    textAlign: 'center',
    fontFamily: Fonts.body,
    fontSize: 17,
    fontWeight: '700',
  },
});
