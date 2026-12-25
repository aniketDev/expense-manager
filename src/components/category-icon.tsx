import { useColorScheme } from 'react-native';
import Svg from 'react-native-svg';

import { CATEGORY_TONES } from '@/constants/category-colors';
import { CATEGORY_ICONS } from '@/constants/category-icons';

const FALLBACK_ICON = CATEGORY_ICONS['ellipsis-horizontal'];

type Props = {
  /** The category's `icon`, as stored. */
  name: string;
  size?: number;
};

/** A category's picture. Screen readers skip it; show the category's name beside it. */
export function CategoryIcon({ name, size = 36 }: Props) {
  const tones = CATEGORY_TONES[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { color, draw } = CATEGORY_ICONS[name] ?? FALLBACK_ICON;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {draw(tones[color])}
    </Svg>
  );
}
