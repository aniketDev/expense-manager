import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

const TRAVEL = 20;

type Props = {
  label: string;
  description?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  isDisabled?: boolean;
};

/** A setting that is on or off. Pressing anywhere on the row changes it. */
export function SwitchRow({ label, description, isOn, onChange, isDisabled = false }: Props) {
  const theme = useTheme();
  const offset = useSharedValue(isOn ? TRAVEL : 0);
  const sliding = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  useEffect(() => {
    offset.set(withTiming(isOn ? TRAVEL : 0, { duration: 160 }));
  }, [isOn, offset]);

  return (
    <Pressable
      style={styles.row}
      onPress={() => onChange(!isOn)}
      disabled={isDisabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: isOn, disabled: isDisabled }}
    >
      <View style={styles.text}>
        <ThemedText style={styles.label}>{label}</ThemedText>
        {description && (
          <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
            {description}
          </ThemedText>
        )}
      </View>
      <View
        style={[
          styles.track,
          isOn
            ? { backgroundColor: theme.accent, borderColor: theme.accent }
            : { backgroundColor: theme.surfaceContainer, borderColor: theme.budgetOutline },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: isOn ? theme.background : theme.textSecondary },
            sliding,
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: 8,
  },
  text: {
    flex: 1,
  },
  label: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    lineHeight: 19,
  },
  track: {
    width: 52,
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1,
    borderRadius: 16,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
});
