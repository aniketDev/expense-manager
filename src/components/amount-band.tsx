import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryIcon } from '@/components/category-icon';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { HeroStatusBar } from '@/components/ui/HeroStatusBar';
import { WaveEdge } from '@/components/ui/WaveEdge';
import { getCategoryTint } from '@/constants/category-colors';
import { CATEGORY_ICONS } from '@/constants/category-icons';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  /** Colours the band, and is drawn on its right. */
  categoryIcon?: string;
  /** Drawn on the right while there is no category. */
  icon?: IconName;
  /** Beside the title, on its right. */
  actions?: ReactNode;
  /** For a shorter band, with a smaller picture of the category. */
  isCompact?: boolean;
  /** The amount. Leave room for the category's icon on the right. */
  children: ReactNode;
};

/** The top of a screen about an amount: a band in the category's colour, with a close button. */
export function AmountBand({
  title,
  categoryIcon,
  icon: plainIcon,
  actions,
  isCompact = false,
  children,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const icon = categoryIcon ? CATEGORY_ICONS[categoryIcon] : undefined;
  const tint = icon ? getCategoryTint(icon.color) : theme.hero;
  const bandColor = useAnimatedStyle(() => ({
    backgroundColor: withTiming(tint, { duration: 250 }),
  }));

  return (
    <Animated.View style={[styles.band, { paddingTop: insets.top }, bandColor]}>
      {/* The band is pale in both modes, so the status bar needs dark icons. */}
      {Platform.OS === 'android' && <HeroStatusBar />}
      <WaveEdge />
      {categoryIcon && (
        <View style={[styles.icon, isCompact && styles.iconCompact]} pointerEvents="none">
          {!isCompact && <View style={styles.dot} />}
          <Animated.View key={categoryIcon} entering={ZoomIn.duration(220)}>
            <View style={styles.tilt}>
              <CategoryIcon name={categoryIcon} size={isCompact ? 60 : 88} />
            </View>
          </Animated.View>
        </View>
      )}

      {!categoryIcon && plainIcon && (
        <View style={[styles.icon, styles.iconCompact]} pointerEvents="none">
          <Icon name={plainIcon} size={44} color={theme.onHero} strokeWidth={1.6} />
        </View>
      )}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Icon name="close" size={26} color={theme.onHero} />
        </TouchableOpacity>
        <ThemedText style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </ThemedText>
        {/* Keeps the title in the middle when nothing is on its right. */}
        {actions || <View style={styles.button} />}
      </View>

      {children}
    </Animated.View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    band: {
      paddingBottom: 34,
    },
    icon: {
      position: 'absolute',
      right: -2,
      bottom: 20,
      width: 108,
      height: 108,
      borderRadius: 54,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.heroGlow,
    },
    iconCompact: {
      right: 16,
      bottom: 26,
      width: 76,
      height: 76,
    },
    dot: {
      position: 'absolute',
      left: -32,
      top: -14,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: theme.heroGlow,
    },
    tilt: {
      transform: [{ rotate: '10deg' }],
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingTop: 6,
    },
    button: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      flexShrink: 1,
      textAlign: 'center',
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 32,
      fontWeight: '600',
      color: theme.onHero,
    },
  });
