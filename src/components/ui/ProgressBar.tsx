import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** Percentage; anything outside 0–100 is clamped. */
  percent: number;
  color: string;
  /** For bars on a coloured card. Leave out for the usual outlined bar. */
  trackColor?: string;
  height?: number;
};

export function ProgressBar({ percent, color, trackColor, height = 8 }: Props) {
  const theme = useTheme();
  const borderRadius = height / 2;
  const width = `${Math.min(Math.max(percent, 0), 100)}%` as const;

  return (
    <View
      style={{
        height,
        borderRadius,
        borderWidth: trackColor ? 0 : 1,
        borderColor: theme.budgetOutline,
        backgroundColor: trackColor ?? theme.background,
        overflow: 'hidden',
      }}
    >
      <View style={{ height: '100%', width, borderRadius, backgroundColor: color }} />
    </View>
  );
}
