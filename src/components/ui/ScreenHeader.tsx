import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

type Props = {
  title: string;
  /** Use `close` for modals. */
  backIcon?: IconName;
  rightIcon?: IconName;
  /** What screen readers call the right button. Defaults to the icon's name. */
  rightLabel?: string;
  onRightPress?: () => void;
};

export function ScreenHeader({
  title,
  backIcon = 'arrow-back',
  rightIcon,
  rightLabel,
  onRightPress,
}: Props) {
  const theme = useTheme();
  const router = useRouter();
  const buttonStyle = [styles.button, { backgroundColor: theme.surfaceContainer }];

  return (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={buttonStyle}
        accessibilityRole="button"
        accessibilityLabel={backIcon === 'close' ? 'Close' : 'Back'}
      >
        <MaterialIcons name={backIcon} size={24} color={theme.text} />
      </TouchableOpacity>
      <ThemedText style={styles.title}>{title}</ThemedText>
      {rightIcon ? (
        <TouchableOpacity
          onPress={onRightPress}
          style={buttonStyle}
          accessibilityRole="button"
          accessibilityLabel={rightLabel ?? rightIcon}
        >
          <MaterialIcons name={rightIcon} size={22} color={theme.text} />
        </TouchableOpacity>
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spacer: {
    width: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
});
