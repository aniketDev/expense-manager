import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

import { Bird, getBirdState } from '@/components/budget-bird';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget } from '@/utils/budget';
import { formatCurrency } from '@/utils/format';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 236;
const STROKE = 26;
const RADIUS = (SIZE - STROKE) / 2 - 4;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 3;

type Props = {
  /** Largest first. Shares are of the total, from 0 to 1. */
  slices: { key: string; share: number; color: string }[];
  /** Says what `total` is. */
  label: string;
  total: number;
  budget: number | undefined;
};

/** A month's spending as a ring of its categories, with the bird sitting on top. */
export function CategoryDonut({ slices, label, total, budget }: Props) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }));
  }, [progress]);

  // A ring in the background's colour, on top, that shortens to uncover the slices.
  const uncover = useAnimatedProps(() => ({
    strokeDashoffset: -progress.get() * LENGTH,
  }));

  const starts = slices.map((_, index) =>
    slices.slice(0, index).reduce((sum, { share }) => sum + share, 0),
  );
  const gap = slices.length > 1 ? GAP : 0;

  return (
    <View style={styles.wrap}>
      <Svg width={350} height={250} style={styles.dots}>
        <Circle cx={38} cy={64} r={26} fill={theme.surfaceContainerHighest} />
        <Circle cx={318} cy={196} r={30} fill={theme.surfaceContainerHighest} />
        <Circle cx={320} cy={62} r={9} fill={theme.surfaceContainerHighest} />
        <Circle cx={26} cy={186} r={12} fill={theme.surfaceContainerHighest} />
      </Svg>

      <Svg width={SIZE} height={SIZE}>
        <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={slices.length ? theme.background : theme.surfaceContainerHighest}
            strokeWidth={STROKE}
          />
          {slices.map(({ key, share, color }, index) => {
            const length = Math.max(share * LENGTH - gap, 1.5);
            return (
              <Circle
                key={key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={color}
                strokeWidth={STROKE}
                strokeDasharray={`${length} ${LENGTH - length}`}
                strokeDashoffset={-starts[index] * LENGTH}
              />
            );
          })}
          {slices.length > 0 && (
            <AnimatedCircle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={theme.background}
              strokeWidth={STROKE + 2}
              strokeDasharray={`${LENGTH} ${LENGTH}`}
              animatedProps={uncover}
            />
          )}
        </G>
      </Svg>

      <Svg width={62} height={62} style={styles.bird}>
        <Bird mood={getBirdState(total, budget).mood} />
      </Svg>

      <View style={styles.middle} accessible>
        <ThemedText style={[styles.label, { color: theme.textSecondary }]}>{label}</ThemedText>
        <ThemedText style={styles.total} numberOfLines={1} adjustsFontSizeToFit>
          {formatCurrency(total)}
        </ThemedText>
        {budget !== undefined && (
          <ThemedText
            style={[
              styles.label,
              { color: total > budget ? theme.error : theme.textSecondary },
              total > budget && styles.over,
            ]}
          >
            {describeBudget(total, budget)}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    width: SIZE,
    height: SIZE,
    // Room for the bird.
    marginTop: 44,
    marginBottom: 20,
  },
  dots: {
    position: 'absolute',
    left: -57,
    top: -10,
  },
  bird: {
    position: 'absolute',
    left: 88,
    top: -51,
  },
  middle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 44,
    right: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 20,
  },
  over: {
    fontWeight: '700',
  },
  total: {
    fontFamily: Fonts.heading,
    fontSize: 36,
    lineHeight: 46,
    fontWeight: '700',
  },
});
