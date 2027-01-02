import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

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
  backIcon = 'back',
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
          <Icon name={backIcon} size={24} color={theme.text} />
        </TouchableOpacity>
      )}
      <ThemedText
        style={isTab ? styles.tabTitle : styles.title}
        accessibilityRole="header"
        numberOfLines={1}
      >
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
          <Icon name={rightIcon} size={22} color={theme.text} />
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
    gap: 12,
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
    // The same as a button, so that nothing moves when one comes or goes.
    height: 44,
  },
  title: {
    // A long title is cut short, so it never pushes the buttons off the screen.
    flexShrink: 1,
    fontFamily: Fonts.heading,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '600',
  },
  tabTitle: {
    flexShrink: 1,
    marginLeft: 4,
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 40,
    fontWeight: '700',
  },
});
