import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const EDGE = 5;

type Props = {
  label: string;
  onPress: () => void;
  /** Shows a spinner and ignores presses. */
  isBusy?: boolean;
  /** Greyed out while something is missing. Pressing it still works, to say what. */
  isMuted?: boolean;
};

/** A screen's main button. It has a solid lower edge and presses down onto it. */
export function RaisedButton({ label, onPress, isBusy = false, isMuted = false }: Props) {
  const theme = useTheme();
  const depth = useSharedValue(0);
  const pressing = useAnimatedStyle(() => ({ transform: [{ translateY: depth.get() }] }));

  return (
    <Pressable
      style={styles.button}
      onPressIn={() => depth.set(withTiming(EDGE - 1, { duration: 80 }))}
      onPressOut={() => depth.set(withTiming(0, { duration: 140 }))}
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: isBusy, disabled: isBusy }}
    >
      {!isMuted && (
        <View style={[styles.face, styles.edge, { backgroundColor: theme.primaryEdge }]} />
      )}
      <Animated.View
        style={[
          styles.face,
          { backgroundColor: isMuted ? theme.surfaceContainerHigh : theme.primary },
          pressing,
        ]}
      >
        {isBusy ? (
          <ActivityIndicator color={theme.onPrimary} />
        ) : (
          <ThemedText
            style={[styles.label, { color: isMuted ? theme.textSecondary : theme.onPrimary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.4}
          >
            {label}
          </ThemedText>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54 + EDGE,
  },
  face: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  edge: {
    position: 'absolute',
    top: EDGE,
    left: 0,
    right: 0,
  },
  label: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '600',
  },
});
