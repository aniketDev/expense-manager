import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import { getBudgetStatus } from '@/utils/budget';

export type BirdMood = 'happy' | 'calm' | 'worried' | 'asleep';

/**
 * The bird's mood and coins follow the budget: a full nest, one coin when low, then none.
 *
 * @param spent `null` until it loads.
 */
export function getBirdState(
  spent: number | null,
  budget: number | undefined,
): { mood: BirdMood; coins: number } {
  if (spent === 0) return { mood: 'asleep', coins: 3 };
  if (spent === null || budget === undefined) return { mood: 'calm', coins: 3 };
  const status = getBudgetStatus(spent, budget);
  if (status === 'over') return { mood: 'worried', coins: 0 };
  return status === 'near' ? { mood: 'calm', coins: 1 } : { mood: 'happy', coins: 3 };
}

const WIDTH = 160;
const HEIGHT = 128;
const INK = '#1b1f33';
const COINS = [
  { x: 118, y: 77 },
  { x: 80, y: 79 },
  { x: 99, y: 75 },
];

type Props = {
  mood: BirdMood;
  /** How many coins are in the nest, up to three. */
  coins: number;
  /** The bird hops whenever this changes. */
  hopKey: string | number;
};

/** The SpendNest bird on its nest of coins. Decoration only: say what it means in text too. */
export function BudgetBird({ mood, coins, hopKey }: Props) {
  const theme = useTheme();
  const y = useSharedValue(0);

  useEffect(() => {
    y.set(
      withDelay(
        300,
        withSequence(
          withTiming(-7, { duration: 150, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) }),
        ),
      ),
    );
  }, [hopKey, y]);

  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  return (
    <View
      style={styles.scene}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={WIDTH} height={HEIGHT} style={styles.layer}>
        <Circle cx={116} cy={38} r={30} fill={theme.heroSun} />
        <Branch />
      </Svg>

      <Animated.View style={[styles.layer, hop]}>
        <Svg width={WIDTH} height={HEIGHT}>
          <G transform="translate(70 22)">
            <Bird mood={mood} />
          </G>
        </Svg>
      </Animated.View>

      <Svg width={WIDTH} height={HEIGHT} style={styles.layer}>
        <Nest coins={coins} />
      </Svg>
    </View>
  );
}

/** The branch under the nest. */
export function Branch() {
  return (
    <>
      <Path
        d="M164 119c-30-9-62-4-112-9"
        fill="none"
        stroke="#7a5a45"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <Leaf x={54} y={110} angle={-60} color="#8fd19e" />
      <Leaf x={50} y={110} angle={150} color="#5fae74" />
      <Leaf x={142} y={113} angle={-50} color="#8fd19e" />
      <Leaf x={146} y={116} angle={40} color="#5fae74" />
    </>
  );
}

export function Nest({ coins }: { coins: number }) {
  return (
    <>
      {COINS.slice(0, coins).map(({ x, y: coinY }) => (
        <G key={x}>
          <Circle cx={x} cy={coinY} r={10} fill="#f5b841" />
          <Circle cx={x} cy={coinY} r={6} fill="none" stroke="#c9861e" strokeWidth={2} />
        </G>
      ))}
      <Path d="M64 80h70c0 20-13 30-35 30S64 100 64 80z" fill="#b98a5e" />
      <Path
        d="M62 82c20 7 54 7 74 0M66 91c18 7 48 7 66 0M73 100c14 5 38 5 52 0M76 78l8 24M122 78l-9 25M96 80l5 25"
        fill="none"
        stroke="#8c6242"
        strokeWidth={2.8}
        strokeLinecap="round"
      />
    </>
  );
}

export type BirdColors = { body: string; wing: string; belly: string };

const BLUE: BirdColors = { body: '#6cc0e8', wing: '#2c78a8', belly: '#f7a35f' };

/** The bird alone, about 60 × 58, for use inside an `Svg`. */
export function Bird({ mood, colors = BLUE }: { mood: BirdMood; colors?: BirdColors }) {
  return (
    <>
      <Path d="M43 38l17 5-3 8-18-5z" fill={colors.wing} />
      <Path d="M27 50v7M34 50v7" stroke="#c9792b" strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M22 10c0-5 3-8 7-8-1 3-1 5-3 8z" fill={colors.wing} />
      <Ellipse cx={31} cy={35} rx={18} ry={16.5} fill={colors.body} />
      <Circle cx={21} cy={21} r={13} fill={colors.body} />
      <Path
        d="M10 28c-1 14 8 23.5 21 23.5 5 0 9-1.5 12-4.5C31 47 21 41 18 30z"
        fill={colors.belly}
      />
      <Ellipse cx={15} cy={26} rx={5.5} ry={3.6} fill="#ffffff" />
      <Eye mood={mood} />
      <Path d="M9 19.5 0 23.5l9.5 2.5z" fill="#f5b841" />
      <Path d="M27 30c11-3 21 3 23 13-11 4-21-1-23-13z" fill={colors.wing} />
      <Path
        d="M33 34c4 0 8 2 10 5"
        stroke={colors.body}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

export function Leaf({
  x,
  y,
  angle,
  color,
}: {
  x: number;
  y: number;
  angle: number;
  color: string;
}) {
  return (
    <Path
      d="M0 0c4-10 14-12 22-8-3 9-13 13-22 8z"
      fill={color}
      transform={`translate(${x} ${y}) rotate(${angle})`}
    />
  );
}

function Eye({ mood }: { mood: BirdMood }) {
  if (mood === 'happy' || mood === 'asleep') {
    return (
      <Path
        d={mood === 'happy' ? 'M13.5 20c1-3 5-3 6 0' : 'M13.5 19c1 2.5 5 2.5 6 0'}
        fill="none"
        stroke={INK}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    );
  }
  if (mood === 'worried') {
    return (
      <>
        <Circle cx={17} cy={20} r={2.6} fill={INK} />
        <Path d="M13 14.5l6-1.5" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <Path
          d="M31 6c2.5 3.5 3.5 5 3.5 6.5a3.5 3.5 0 0 1-7 0C27.5 11 28.5 9.5 31 6z"
          fill="#bfe6f7"
        />
      </>
    );
  }
  return (
    <>
      <Circle cx={17} cy={19} r={2.6} fill={INK} />
      <Circle cx={16.2} cy={18.2} r={0.9} fill="#ffffff" />
    </>
  );
}

const styles = StyleSheet.create({
  scene: {
    width: WIDTH,
    height: HEIGHT,
  },
  layer: {
    position: 'absolute',
  },
});
