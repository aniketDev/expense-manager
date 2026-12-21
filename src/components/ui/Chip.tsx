import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  icon?: ComponentProps<typeof MaterialIcons>['name'];
  /** Tints the chip while it is selected. */
  color?: string;
  isSelected: boolean;
  onPress: () => void;
};

/** One choice in a group where a single option can be selected. */
export function Chip({ label, icon, color, isSelected, onPress }: Props) {
  const theme = useTheme();
  const selectedColor = color ? color + '33' : theme.backgroundSelected;

  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          backgroundColor: isSelected ? selectedColor : theme.backgroundCard,
          borderColor: isSelected ? theme.text : theme.border,
        },
      ]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
    >
      {icon && <MaterialIcons name={icon} size={20} color={theme.text} />}
      <ThemedText style={styles.label}>{label}</ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 99,
    borderWidth: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
});
