import type { ReactNode } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  icon?: ReactNode;
  isSelected: boolean;
  onPress: () => void;
};

/** One choice in a group where a single option can be selected. */
export function Chip({ label, icon, isSelected, onPress }: Props) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          backgroundColor: isSelected ? theme.backgroundSelected : theme.backgroundCard,
          borderColor: isSelected ? theme.accent : theme.border,
        },
      ]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
    >
      {icon}
      <ThemedText style={styles.label} numberOfLines={1}>
        {label}
      </ThemedText>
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
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});
