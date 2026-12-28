import { CATEGORY_ICONS, type IconTones } from '@/constants/category-icons';

/** The shades an icon is drawn in, by its colour, softened to suit each mode's background. */
export const CATEGORY_TONES: Record<'light' | 'dark', Record<string, IconTones>> = {
  light: {
    '#FF6B6B': { main: '#fa847c', deep: '#c14c55', light: '#ffd3c8' },
    '#FF8C94': { main: '#f999aa', deep: '#c25674', light: '#ffd9e0' },
    '#FFD93D': { main: '#facd4d', deep: '#b58119', light: '#fff3cc' },
    '#FFEAA7': { main: '#eed082', deep: '#ae8434', light: '#fbebc0' },
    '#96CEB4': { main: '#89c896', deep: '#478a5d', light: '#d5eed6' },
    '#A8E6CF': { main: '#91d4bc', deep: '#46927d', light: '#d3f0e4' },
    '#4ECDC4': { main: '#51c3b9', deep: '#25827f', light: '#cdefea' },
    '#45B7D1': { main: '#6ab8dc', deep: '#377da6', light: '#cfe9f5' },
    '#DDA0DD': { main: '#ce9ad6', deep: '#8c599c', light: '#f0d9f3' },
    '#C9CCD5': { main: '#b0b6c8', deep: '#717790', light: '#dfe2ec' },
    '#FFA94D': { main: '#faa86c', deep: '#c16829', light: '#ffe2cb' },
    '#9775FA': { main: '#a896f0', deep: '#6754bb', light: '#e3dcff' },
  },
  dark: {
    '#FF6B6B': { main: '#ff8f87', deep: '#c9525a', light: '#ffe1d6' },
    '#FF8C94': { main: '#ffa6b4', deep: '#cc5f7c', light: '#ffe4e8' },
    '#FFD93D': { main: '#ffd75e', deep: '#c08a1e', light: '#fff7dc' },
    '#FFEAA7': { main: '#f6de9a', deep: '#b98f3e', light: '#fff7df' },
    '#96CEB4': { main: '#9bd3a5', deep: '#4f9464', light: '#e3f4dc' },
    '#A8E6CF': { main: '#a5dfc9', deep: '#4e9c87', light: '#e6f8f0' },
    '#4ECDC4': { main: '#5fcfc4', deep: '#2a8c88', light: '#ddf6f2' },
    '#45B7D1': { main: '#7cc4e4', deep: '#3f86b0', light: '#ddf1fa' },
    '#DDA0DD': { main: '#d9a9e0', deep: '#9460a5', light: '#f8e8fa' },
    '#C9CCD5': { main: '#bfc4d4', deep: '#7a8099', light: '#eceef5' },
    '#FFA94D': { main: '#ffb27a', deep: '#c96f2e', light: '#ffe9d6' },
    '#9775FA': { main: '#b3a2f5', deep: '#6f5cc4', light: '#eae4ff' },
  },
};

/** A pale version of a category colour, for large areas with dark text in both modes. */
export function getCategoryTint(color: string) {
  const main = CATEGORY_TONES.dark[color].main;
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(main.slice(start, start + 2), 16);
    return Math.round((value + 255) / 2)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

/** The main shade a category's icon is drawn in, for charts. */
export function getIconColor(icon: string, scheme: 'light' | 'dark') {
  const { color } = CATEGORY_ICONS[icon] ?? CATEGORY_ICONS['ellipsis-horizontal'];
  return CATEGORY_TONES[scheme][color].main;
}
