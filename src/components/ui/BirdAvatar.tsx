import Svg, { Circle, ClipPath, Defs, G } from 'react-native-svg';

import { Bird } from '@/components/budget-bird';
import { useTheme } from '@/hooks/use-theme';

/** The signed-in user or guest as the SpendNest bird. In groups use `Avatar`, to tell people apart. */
export function BirdAvatar({ size = 46 }: { size?: number }) {
  const theme = useTheme();

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 50 50"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <ClipPath id="portrait">
          <Circle cx={25} cy={25} r={25} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#portrait)">
        <Circle cx={25} cy={25} r={25} fill={theme.heroSun} />
        <G transform="translate(3.5 5.5) scale(1.12)">
          <Bird mood="happy" />
        </G>
      </G>
    </Svg>
  );
}
