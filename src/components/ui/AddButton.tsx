import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const EDGE = 5;

/** The round + button. It has a solid lower edge and presses down onto it. */
export function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const depth = useSharedValue(0);
  const pressing = useAnimatedStyle(() => ({ transform: [{ translateY: depth.get() }] }));

  return (
    <Pressable
      style={styles.add}
      onPressIn={() => depth.set(withTiming(EDGE - 1, { duration: 80 }))}
      onPressOut={() => depth.set(withTiming(0, { duration: 140 }))}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.addEdge} />
      <Animated.View style={[styles.addFace, pressing]}>
        <MaterialIcons name="add" size={38} color={theme.onPrimary} />
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    add: {
      width: 82,
      height: 82 + EDGE,
      padding: 7,
      // A ring of the background colour, so that the button stands clear of what is behind it.
      borderRadius: 32,
      backgroundColor: theme.background,
    },
    addEdge: {
      position: 'absolute',
      left: 7,
      right: 7,
      top: 7 + EDGE,
      height: 68,
      borderRadius: 25,
      backgroundColor: theme.primaryEdge,
    },
    addFace: {
      width: 68,
      height: 68,
      borderRadius: 25,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
    },
  });
