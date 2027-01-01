import type { ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { Bird, Branch, Leaf, Nest, type BirdColors } from '@/components/budget-bird';
import { useTheme } from '@/hooks/use-theme';

export type Scene = 'nest' | 'coins' | 'ring' | 'flock' | 'house' | 'letter' | 'broken';

const CORAL: BirdColors = { body: '#f5a3a0', wing: '#c25b62', belly: '#ffe0b8' };
const GREEN: BirdColors = { body: '#9ed6a8', wing: '#4b9163', belly: '#fff0b8' };

const SCENES: Record<Scene, () => ReactNode> = {
  nest: () => (
    <G transform="translate(-20 2) scale(1.45)">
      <Branch />
      <G transform="translate(70 22)">
        <Bird mood="happy" />
      </G>
      <Nest coins={3} />
    </G>
  ),
  coins: () => (
    <>
      <CoinStack x={34} count={2} />
      <CoinStack x={92} count={4} />
      <CoinStack x={150} count={6} />
      <G transform="translate(134 26) scale(1.3)">
        <Bird mood="happy" />
      </G>
    </>
  ),
  ring: () => (
    <>
      <G fill="none" strokeWidth={24} transform="rotate(-90 120 122)">
        <Arc from={0} to={0.42} color="#f5d06a" />
        <Arc from={0.42} to={0.68} color="#8fd19e" />
        <Arc from={0.68} to={0.86} color="#f59aa8" />
        <Arc from={0.86} to={1} color="#f7a35f" />
      </G>
      <G transform="translate(91 -1) scale(0.95)">
        <Bird mood="calm" />
      </G>
    </>
  ),
  flock: () => (
    <>
      <Path
        d="M8 152c60 8 150-10 224-2"
        fill="none"
        stroke="#7a5a45"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Leaf x={20} y={154} angle={60} color="#5fae74" />
      <Leaf x={222} y={152} angle={-70} color="#8fd19e" />
      <Leaf x={152} y={156} angle={60} color="#8fd19e" />
      {/* The first bird faces the other two. */}
      <G transform="translate(84 82) scale(-1.2 1.2)">
        <Bird mood="happy" colors={CORAL} />
      </G>
      <G transform="translate(94 78) scale(1.2)">
        <Bird mood="happy" />
      </G>
      <G transform="translate(168 88) scale(1.05)">
        <Bird mood="calm" colors={GREEN} />
      </G>
    </>
  ),
  house: () => (
    <>
      <Defs>
        <ClipPath id="door">
          <Circle cx={120} cy={106} r={25} />
        </ClipPath>
      </Defs>
      <Rect x={113} y={164} width={14} height={30} fill="#7a5a45" />
      <Rect x={70} y={62} width={100} height={108} rx={10} fill="#f6dcae" />
      <Path
        d="M56 72l64-52 64 52"
        fill="none"
        stroke="#e08a7d"
        strokeWidth={17}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M76 64l44-36 44 36z" fill="#f6dcae" />
      <Circle cx={120} cy={106} r={25} fill="#6b4c3b" />
      <G clipPath="url(#door)">
        <G transform="translate(97 88) scale(1.1)">
          <Bird mood="asleep" />
        </G>
      </G>
      <Path d="M114 148v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#c9861e" strokeWidth={3.5} />
      <Rect x={110} y={147} width={20} height={15} rx={4} fill="#f5b841" />
    </>
  ),
  letter: () => (
    <>
      <Rect x={50} y={94} width={140} height={88} rx={12} fill="#fffaf0" />
      <Path
        d="M54 100l66 46 66-46M54 178l46-44M186 178l-46-44"
        fill="none"
        stroke="#dccbab"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={120} cy={144} r={11} fill="#f0938c" />
      <G transform="translate(84 25) scale(1.22)">
        <Bird mood="happy" />
      </G>
    </>
  ),
  broken: () => (
    <G transform="translate(12 0)">
      <Path
        d="M6 146c34 5 74 4 112-3"
        fill="none"
        stroke="#7a5a45"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Path d="M114 138l10 1-5 5 8 4-11 2z" fill="#7a5a45" />
      <G transform="rotate(24 142 146)">
        <Path
          d="M146 146c26-3 52-4 80-3"
          fill="none"
          stroke="#7a5a45"
          strokeWidth={9}
          strokeLinecap="round"
        />
        <Path d="M150 141l-12-2 6 6-9 3 15 3z" fill="#7a5a45" />
        <Leaf x={196} y={139} angle={0} color="#5fae74" />
      </G>
      <Leaf x={128} y={184} angle={18} color="#8fd19e" />
      <Leaf x={22} y={153} angle={40} color="#5fae74" />
      {/* It looks at the part that broke off. */}
      <G transform="translate(128 54) scale(-1.6 1.6)">
        <Bird mood="calm" />
      </G>
    </G>
  ),
};

type Props = { scene: Scene; width?: number };

/** A picture of the SpendNest bird, for a `hero` background. Decoration only. */
export function BirdScene({ scene, width = 220 }: Props) {
  const theme = useTheme();

  return (
    <Svg
      width={width}
      height={(width * 194) / 240}
      viewBox="0 0 240 194"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Circle cx={134} cy={92} r={78} fill={theme.heroSun} />
      {SCENES[scene]()}
    </Svg>
  );
}

function CoinStack({ x, count }: { x: number; count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <Rect
      key={index}
      x={x}
      y={178 - index * 13}
      width={50}
      height={13}
      rx={6}
      fill="#f5b841"
      stroke="#c9861e"
      strokeWidth={2}
    />
  ));
}

function Arc({ from, to, color }: { from: number; to: number; color: string }) {
  const length = 2 * Math.PI * 56;
  const drawn = (to - from) * length - 4;
  return (
    <Circle
      cx={120}
      cy={122}
      r={56}
      stroke={color}
      strokeDasharray={`${drawn} ${length - drawn}`}
      strokeDashoffset={-from * length}
    />
  );
}
