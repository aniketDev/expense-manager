import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

type Props = {
  title: string;
  /** For a tab's main screen: a large title and no back button. */
  isTab?: boolean;
  /** Use `close` for modals. */
  backIcon?: IconName;
  rightIcon?: IconName;
  /** What screen readers call the right button. Defaults to the icon's name. */
  rightLabel?: string;
  onRightPress?: () => void;
  /** Shown on the right in place of a button. */
  rightContent?: ReactNode;
};

export function ScreenHeader({
  title,
  isTab = false,
  backIcon = 'arrow-back',
  rightIcon,
  rightLabel,
  onRightPress,
  rightContent,
}: Props) {
  const theme = useTheme();
  const router = useRouter();
  const buttonStyle = [styles.button, { backgroundColor: theme.surfaceContainer }];

  return (
    <View style={styles.header}>
      {!isTab && (
        <TouchableOpacity
          onPress={() => router.back()}
          style={buttonStyle}
          accessibilityRole="button"
          accessibilityLabel={backIcon === 'close' ? 'Close' : 'Back'}
        >
          <MaterialIcons name={backIcon} size={24} color={theme.text} />
        </TouchableOpacity>
      )}
      <ThemedText style={isTab ? styles.tabTitle : styles.title} accessibilityRole="header">
        {title}
      </ThemedText>
      {rightContent ? (
        rightContent
      ) : rightIcon ? (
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
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spacer: {
    width: 44,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '600',
  },
  tabTitle: {
    marginLeft: 4,
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 40,
    fontWeight: '700',
  },
});
