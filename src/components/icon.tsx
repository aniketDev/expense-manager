import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

const ICONS = {
  remove: <Path d="M5 12h14" />,
  add: <Path d="M12 5v14M5 12h14" />,
  alert: <Path d="M12 5.5v8M12 18h.01" strokeWidth={2.4} />,
  back: <Path d="M19.5 12h-15M11 5.5 4.5 12l6.5 6.5" />,
  backspace: (
    <Path d="M9 5.5h10.5A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5H9L3 12zM12 9.5l5 5M17 9.5l-5 5" />
  ),
  bell: <Path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.5 6 2 7H4c.5-1 2-2.5 2-7zM10 20a2.2 2.2 0 0 0 4 0" />,
  calendar: (
    <>
      <Rect x={4} y={5.5} width={16} height={14.5} rx={2.5} />
      <Path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  categories: (
    <>
      <Path d="m12 3.5 4 6.5H8z" />
      <Circle cx={7.5} cy={17} r={3.5} />
      <Rect x={13.5} y={13.5} width={7} height={7} rx={1} />
    </>
  ),
  check: <Path d="m6.5 12.5 4 4 7-8.5" />,
  'chevron-down': <Path d="m6 9.5 6 6 6-6" />,
  'chevron-left': <Path d="m14.5 6-6 6 6 6" />,
  'chevron-right': <Path d="m9.5 6 6 6-6 6" />,
  'chevron-up': <Path d="m6 14.5 6-6 6 6" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  code: <Path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16" />,
  copy: (
    <>
      <Rect x={8.5} y={8.5} width={12} height={12} rx={2.5} />
      <Path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  delete: <Path d="M5 7h14M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
  drag: <Path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01" />,
  edit: <Path d="M4.5 19.5l1-4.5L16 4.5 19.5 8 9 18.5z" />,
  expenses: <Path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4 6.5h.01M4 12h.01M4 17.5h.01" />,
  groups: (
    <>
      <Circle cx={9} cy={8.5} r={3.5} />
      <Path d="M2.5 19.5c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 5.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.6 3.5 5" />
    </>
  ),
  home: <Path d="M3.5 11.5 12 4l8.5 7.5M6 10v9.5h12V10" />,
  insights: (
    <>
      <Path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z" />
      <Path d="M15.5 3.8a8.5 8.5 0 0 1 4.7 4.7h-4.7z" />
    </>
  ),
  label: <Path d="M4 6.5h10.5L20 12l-5.5 5.5H4z" />,
  lock: (
    <>
      <Rect x={5.5} y={10.5} width={13} height={9.5} rx={2.5} />
      <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  mail: (
    <>
      <Rect x={3.5} y={5.5} width={17} height={13} rx={2.5} />
      <Path d="m4 7.5 8 6 8-6" />
    </>
  ),
  message: (
    <Path d="M5.5 4.5h13a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H11l-4.5 3.5V17h-1a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2zM8 9h8M8 12.5h5" />
  ),
  note: <Path d="M5 6.5h14M5 12h14M5 17.5h8" />,
  offline: (
    <Path d="M8.5 6.8A5.5 5.5 0 0 1 17.4 10 4.3 4.3 0 0 1 20 17M16.5 18.5H7a4.5 4.5 0 0 1-.6-9M4 4l16 16" />
  ),
  payment: (
    <>
      <Rect x={3} y={6.5} width={18} height={11} rx={2} />
      <Circle cx={12} cy={12} r={2.5} />
    </>
  ),
  person: (
    <>
      <Circle cx={12} cy={8} r={3.8} />
      <Path d="M4.5 20c.5-4 3.7-6 7.5-6s7 2 7.5 6" />
    </>
  ),
  'person-add': (
    <>
      <Circle cx={9.5} cy={8.5} r={3.5} />
      <Path d="M3 19.5c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M19 7.5v6M16 10.5h6" />
    </>
  ),
  phone: (
    <>
      <Rect x={6.5} y={3} width={11} height={18} rx={2.5} />
      <Path d="M11 18h2" />
    </>
  ),
  refresh: <Path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4L19.5 9M19.5 4.5V9H15" />,
  search: (
    <>
      <Circle cx={10.5} cy={10.5} r={6.5} />
      <Path d="m15.5 15.5 5 5" />
    </>
  ),
  shop: (
    <Path d="M4 9.5 5.5 4.5h13L20 9.5M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0M5.5 12.5v7h13v-7M10 19.5v-4h4v4" />
  ),
  trend: <Path d="m4 16.5 5-5 4 4 7-8M15.5 7.5H20V12" />,
  wallet: (
    <>
      <Rect x={3.5} y={6} width={17} height={13} rx={2.5} />
      <Path d="M20.5 10.5H15a2 2 0 0 0 0 4h5.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  size: number;
  color: ColorValue;
  strokeWidth?: number;
};

/** The app's own outline icons for its interface. Category icons are `CategoryIcon`. */
export function Icon({ name, size, color, strokeWidth = 1.9 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONS[name]}
      </G>
    </Svg>
  );
}
