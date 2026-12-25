import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MINUS, PLUS, type CalculatorKey } from '@/utils/calculator';

const ROWS: CalculatorKey[][] = [
  ['1', '2', '3', 'back'],
  ['4', '5', '6', PLUS],
  ['7', '8', '9', MINUS],
  ['.', '0', '00', '='],
];

const SPOKEN: Record<string, string> = {
  back: 'Delete',
  [PLUS]: 'Plus',
  [MINUS]: 'Minus',
  '=': 'Equals',
  '.': 'Decimal point',
  '00': 'Double zero',
};

type Props = {
  onPress: (key: CalculatorKey) => void;
  /** Holding the delete key. */
  onClear: () => void;
  /** Shorter keys, for small phones. */
  isCompact?: boolean;
};

/** Number keys that can also add and subtract, for typing an amount. */
export function AmountKeypad({ onPress, onClear, isCompact = false }: Props) {
  const theme = useTheme();

  return (
    <View>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key, column) => (
            <Pressable
              key={key}
              style={({ pressed }) => [
                styles.key,
                isCompact && styles.keyCompact,
                pressed && { backgroundColor: theme.backgroundSelected },
              ]}
              onPress={() => onPress(key)}
              onLongPress={key === 'back' ? onClear : undefined}
              accessibilityRole="button"
              accessibilityLabel={SPOKEN[key] ?? key}
              accessibilityHint={key === 'back' ? 'Hold to clear the amount' : undefined}
            >
              {key === 'back' ? (
                <MaterialIcons name="backspace" size={24} color={theme.textSecondary} />
              ) : (
                <ThemedText
                  style={[styles.keyText, { color: column === 3 ? theme.accent : theme.text }]}
                  maxFontSizeMultiplier={1.2}
                >
                  {key}
                </ThemedText>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyCompact: {
    height: 44,
  },
  keyText: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 42,
    fontWeight: '600',
  },
});
