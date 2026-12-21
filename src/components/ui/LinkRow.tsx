import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  onPress: () => void;
};

/** A card-style row that opens another screen. */
export function LinkRow({ icon, label, onPress }: Props) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.row,
        { borderColor: theme.surfaceContainerHigh, backgroundColor: theme.backgroundCard },
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <MaterialIcons name={icon} size={22} color={theme.iconAccent} />
      <ThemedText style={styles.label}>{label}</ThemedText>
      <MaterialIcons name="chevron-right" size={24} color={theme.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  label: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
});
