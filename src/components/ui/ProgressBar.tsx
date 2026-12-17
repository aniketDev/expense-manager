import { View } from 'react-native';

type Props = {
  /** Percentage; anything outside 0–100 is clamped. */
  percent: number;
  color: string;
  trackColor: string;
  height?: number;
};

export function ProgressBar({ percent, color, trackColor, height = 6 }: Props) {
  const borderRadius = height / 2;
  const width = `${Math.min(Math.max(percent, 0), 100)}%` as const;

  return (
    <View style={{ height, borderRadius, backgroundColor: trackColor, overflow: 'hidden' }}>
      <View style={{ height: '100%', width, borderRadius, backgroundColor: color }} />
    </View>
  );
}
