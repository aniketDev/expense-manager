import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/** The three shades an icon is drawn in. */
export type IconTones = { main: string; deep: string; light: string };

type Drawing = (tones: IconTones) => ReactNode;

/**
 * SpendNest's own category icons, on a 48 × 48 canvas, by the name stored in the database.
 * `color` picks the shades it is drawn in, from `CATEGORY_TONES`, and is saved with the category.
 * Draw them with `CategoryIcon`.
 */
export const CATEGORY_ICONS: Record<string, { label: string; color: string; draw: Drawing }> = {
  restaurant: {
    label: 'Restaurant',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M11 22c1-8 6-12 13-12s12 4 13 12z" fill={light} />
        <Circle cx={20} cy={16} r={1.8} fill={deep} />
        <Circle cx={27} cy={14.5} r={1.8} fill={deep} />
        <Circle cx={29.5} cy={19} r={1.6} fill={deep} />
        <Path d="M6 23h36c0 11-7 17-18 17S6 34 6 23z" fill={main} />
        <Rect x={4} y={21} width={40} height={5} rx={2.5} fill={deep} />
        <Rect x={16} y={39} width={16} height={4} rx={2} fill={deep} />
      </>
    ),
  },
  cart: {
    label: 'Groceries',
    color: '#96CEB4',
    draw: ({ main, deep, light }) => (
      <>
        <Circle cx={17} cy={16} r={8} fill={deep} />
        <Path d="M17 9c0-3 2-5 5-5 0 3-2 5-5 5z" fill={main} />
        <Path d="M27 23c-2-8 2-15 11-18 2 9-2 16-8 18z" fill={main} />
        <Path
          d="M29 22c1-5 3-9 6-12"
          fill="none"
          stroke={deep}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <Path d="M7 24h34l-3.500 16a4 4 0 0 1-4 3h-19a4 4 0 0 1-4-3z" fill={main} />
        <Path
          d="M16 29l1.200 9M24 29v9M32 29l-1.200 9"
          fill="none"
          stroke={light}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Rect x={4} y={20} width={40} height={6} rx={3} fill={deep} />
      </>
    ),
  },
  'local-cafe': {
    label: 'Coffee',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M9 17h26v14a10 10 0 0 1-10 10h-6A10 10 0 0 1 9 31z" fill={main} />
        <Path d="M35 21h3a5.500 5.500 0 0 1 0 11h-4" fill="none" stroke={main} strokeWidth={3.5} />
        <Rect x={7} y={14} width={30} height={6} rx={3} fill={deep} />
        <Path d="M17 5v5M25 4v6" stroke={main} strokeWidth={3} strokeLinecap="round" />
        <Circle cx={22} cy={29} r={4.5} fill={light} />
      </>
    ),
  },
  car: {
    label: 'Car',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M6 24v-8a7 7 0 0 1 7-7h15c5 0 9 3 11 8l3 7z" fill={deep} />
        <Path d="M11 23v-6a3 3 0 0 1 3-3h6v9z" fill={light} />
        <Path d="M24 14h4c3 0 5 2 6 4l2 5H24z" fill={light} />
        <Path d="M5 23h36c2 0 3 2 3 4v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill={main} />
        <Circle cx={14} cy={37} r={5.5} fill={deep} />
        <Circle cx={14} cy={37} r={2} fill={light} />
        <Circle cx={35} cy={37} r={5.5} fill={deep} />
        <Circle cx={35} cy={37} r={2} fill={light} />
        <Circle cx={41} cy={27.5} r={1.8} fill={light} />
      </>
    ),
  },
  'directions-bus': {
    label: 'Bus',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={6} y={8} width={36} height={29} rx={5} fill={main} />
        <Rect x={10} y={13} width={28} height={11} rx={2} fill={light} />
        <Path d="M23 13h2.500v11H23z" fill={main} />
        <Rect x={6} y={28} width={36} height={4} fill={deep} />
        <Circle cx={15} cy={38} r={4.5} fill={deep} />
        <Circle cx={33} cy={38} r={4.5} fill={deep} />
      </>
    ),
  },
  'local-gas-station': {
    label: 'Fuel',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={8} y={6} width={22} height={36} rx={4} fill={main} />
        <Rect x={12} y={11} width={14} height={10} rx={2} fill={light} />
        <Path
          d="M30 21h3a3 3 0 0 1 3 3v9a3 3 0 0 0 6 0V18l-6-7"
          fill="none"
          stroke={deep}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x={5} y={39} width={28} height={5} rx={2.5} fill={deep} />
        <Path d="M19 25c3 4 4 5 4 7a4 4 0 0 1-8 0c0-2 1-3 4-7z" fill={deep} />
      </>
    ),
  },
  flight: {
    label: 'Flight',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M26 26 38 40l4-2-7-19z" fill={deep} />
        <Path d="M22 22 6 12l3-3 20 6z" fill={deep} />
        <Path d="M10 40l-6-6 3-2 6 1 23-24c3-3 7-4 8-3s0 5-3 8L17 37l1 6-2 3z" fill={main} />
        <Circle cx={38.5} cy={10.5} r={2} fill={light} />
      </>
    ),
  },
  home: {
    label: 'House',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M10 22 24 10l14 12v17a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill={main} />
        <Path
          d="M6 23 24 8l18 15"
          fill="none"
          stroke={deep}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path d="M19.500 42v-9a4.500 4.500 0 0 1 9 0v9z" fill={light} />
      </>
    ),
  },
  flash: {
    label: 'Electricity',
    color: '#FFD93D',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M24 4a14 14 0 0 0-8.500 25c1.800 1.500 2.500 3 2.500 5h12c0-2 .7-3.500 2.500-5A14 14 0 0 0 24 4z"
          fill={main}
        />
        <Path d="M26 10l-8 10h5l-1.500 8 8-10h-5z" fill={light} />
        <Rect x={17.5} y={35} width={13} height={4} rx={2} fill={deep} />
        <Rect x={20} y={40.5} width={8} height={3.5} rx={1.7} fill={deep} />
      </>
    ),
  },
  build: {
    label: 'Repairs',
    color: '#C9CCD5',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M33 5a10 10 0 0 0-10 13L7 34a5 5 0 0 0 7 7l16-16A10 10 0 0 0 43 13l-6 6-6-2-2-6z"
          fill={main}
        />
        <Circle cx={11} cy={37} r={2.3} fill={light} />
        <Path d="M8 7l5 1 10 11-4 4L8 12z" fill={deep} />
        <Path d="M28 32l4-4 10 9a3.500 3.500 0 0 1-5 5z" fill={deep} />
      </>
    ),
  },
  'phone-portrait': {
    label: 'Phone',
    color: '#A8E6CF',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={12} y={4} width={24} height={40} rx={5} fill={deep} />
        <Rect x={15} y={9} width={18} height={28} rx={2} fill={main} />
        <Path d="M21 17.500v11l8.500-5.500z" fill={light} />
        <Circle cx={24} cy={40.5} r={1.5} fill={light} />
      </>
    ),
  },
  receipt: {
    label: 'Receipt',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M10 5h28v38l-4.700-3.500L28.700 43 24 39.500 19.300 43l-4.600-3.500L10 43z"
          fill={main}
        />
        <Rect x={15} y={12} width={18} height={4} rx={2} fill={deep} />
        <Rect x={15} y={20} width={11} height={3} rx={1.5} fill={light} />
        <Rect x={15} y={26} width={18} height={3} rx={1.5} fill={light} />
      </>
    ),
  },
  bag: {
    label: 'Shopping bag',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M10 16h28l2.500 24a3 3 0 0 1-3 3h-27a3 3 0 0 1-3-3z" fill={main} />
        <Path d="M8.200 34h31.600l.7 6a3 3 0 0 1-3 3h-27a3 3 0 0 1-3-3z" fill={light} />
        <Path
          d="M17 22v-7a7 7 0 0 1 14 0v7"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </>
    ),
  },
  checkroom: {
    label: 'Clothes',
    color: '#9775FA',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M17 7 5 14l4 10 5-2v20h20V22l5 2 4-10-12-7c-2 4-12 4-14 0z" fill={main} />
        <Path d="M17 7c2 7 12 7 14 0l-2.500-1h-9z" fill={deep} />
        <Rect x={26} y={22} width={6} height={7} rx={1.5} fill={light} />
      </>
    ),
  },
  'card-giftcard': {
    label: 'Gift',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={8} y={21} width={32} height={22} rx={3} fill={main} />
        <Rect x={5} y={14} width={38} height={9} rx={2.5} fill={deep} />
        <Rect x={21} y={14} width={6} height={29} fill={light} />
        <Path
          d="M24 14C14 14 13 5 18 5c4 0 6 5 6 9zM24 14c10 0 11-9 6-9-4 0-6 5-6 9z"
          fill="none"
          stroke={main}
          strokeWidth={3}
        />
      </>
    ),
  },
  film: {
    label: 'Film',
    color: '#FFEAA7',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={7} y={20} width={34} height={22} rx={3} fill={main} />
        <G transform="rotate(-9 8 18)">
          <Rect x={7} y={11} width={34} height={8} rx={2} fill={deep} />
          <Path d="M13 11h5l-3 8h-5zM23 11h5l-3 8h-5zM33 11h5l-3 8h-5z" fill={light} />
        </G>
        <Rect x={13} y={27} width={15} height={3} rx={1.5} fill={deep} />
        <Rect x={13} y={33} width={9} height={3} rx={1.5} fill={deep} />
      </>
    ),
  },
  'sports-esports': {
    label: 'Games',
    color: '#9775FA',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M14 13h20c7 0 11 9 11 18 0 7-7 8-11 2l-1-2H15l-1 2C10 39 3 38 3 31c0-9 4-18 11-18z"
          fill={main}
        />
        <Path d="M13 18h4v4h4v4h-4v4h-4v-4H9v-4h4z" fill={deep} />
        <Circle cx={32} cy={21} r={2.6} fill={light} />
        <Circle cx={37} cy={26} r={2.6} fill={light} />
      </>
    ),
  },
  'music-note': {
    label: 'Music',
    color: '#DDA0DD',
    draw: ({ main, deep }) => (
      <>
        <Path d="M17 10 40 5v7l-23 5z" fill={deep} />
        <Path d="M15 10h4v26h-4zM36 6h4v25h-4z" fill={deep} />
        <Ellipse cx={13} cy={37} rx={7} ry={5.5} fill={main} />
        <Ellipse cx={34} cy={32} rx={7} ry={5.5} fill={main} />
      </>
    ),
  },
  'menu-book': {
    label: 'Book',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 12C19 8 11 8 4 9v29c7-1 15-1 20 3z" fill={main} />
        <Path d="M24 12c5-4 13-4 20-3v29c-7-1-15-1-20 3z" fill={deep} />
        <Path
          d="M9 17c4 0 7 .5 10 2M9 24c4 0 7 .5 10 2M29 19c3-1.500 6-2 10-2M29 26c3-1.500 6-2 10-2"
          stroke={light}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
      </>
    ),
  },
  medkit: {
    label: 'Medical',
    color: '#DDA0DD',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={14} y={5} width={20} height={9} rx={2.5} fill={deep} />
        <Rect x={10} y={13} width={28} height={30} rx={5} fill={main} />
        <Rect x={10} y={20} width={28} height={16} fill={light} />
        <Path d="M22 23h4v3h3v4h-3v3h-4v-3h-3v-4h3z" fill={deep} />
      </>
    ),
  },
  'fitness-center': {
    label: 'Fitness',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={12} y={21} width={24} height={6} fill={light} />
        <Rect x={9} y={11} width={8} height={26} rx={3} fill={main} />
        <Rect x={31} y={11} width={8} height={26} rx={3} fill={main} />
        <Rect x={3} y={16} width={7} height={16} rx={3} fill={deep} />
        <Rect x={38} y={16} width={7} height={16} rx={3} fill={deep} />
      </>
    ),
  },
  spa: {
    label: 'Spa',
    color: '#A8E6CF',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 40C8 40 3 29 3 20c10 0 18 6 21 20z" fill={deep} />
        <Path d="M24 40c16 0 21-11 21-20-10 0-18 6-21 20z" fill={deep} />
        <Path d="M24 41c-10-9-10-24 0-35 10 11 10 26 0 35z" fill={main} />
        <Path d="M24 34V20" stroke={light} strokeWidth={2.5} strokeLinecap="round" />
      </>
    ),
  },
  school: {
    label: 'Education',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M12 22v12c5 6 19 6 24 0V22z" fill={main} />
        <Path d="M24 8 2 18l22 10 22-10z" fill={deep} />
        <Path
          d="M24 18l15 6v10"
          fill="none"
          stroke={light}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Circle cx={39} cy={36} r={3} fill={main} />
      </>
    ),
  },
  'child-care': {
    label: 'Children',
    color: '#FFD93D',
    draw: ({ main, deep, light }) => (
      <>
        <Circle cx={24} cy={25} r={17} fill={main} />
        <Circle cx={7.5} cy={26} r={4} fill={main} />
        <Circle cx={40.5} cy={26} r={4} fill={main} />
        <Path
          d="M24 8c-1-5 5-6 6-2"
          fill="none"
          stroke={deep}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Circle cx={18} cy={23} r={2.3} fill={deep} />
        <Circle cx={30} cy={23} r={2.3} fill={deep} />
        <Path d="M17 30c3 6 11 6 14 0z" fill={light} />
      </>
    ),
  },
  pets: {
    label: 'Pets',
    color: '#FFA94D',
    draw: ({ main, deep }) => (
      <>
        <Path d="M24 23c7 0 13 8 12 14-1 5-7 4-12 4s-11 1-12-4c-1-6 5-14 12-14z" fill={main} />
        <Ellipse cx={9} cy={22} rx={4} ry={5.5} fill={deep} />
        <Ellipse cx={18} cy={12} rx={4.5} ry={6} fill={deep} />
        <Ellipse cx={30} cy={12} rx={4.5} ry={6} fill={deep} />
        <Ellipse cx={39} cy={22} rx={4} ry={5.5} fill={deep} />
      </>
    ),
  },
  work: {
    label: 'Work',
    color: '#C9CCD5',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M17 14v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
        />
        <Rect x={5} y={13} width={38} height={28} rx={4} fill={main} />
        <Path d="M5 17a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v7c-12 5-26 5-38 0z" fill={deep} />
        <Rect x={20.5} y={23} width={7} height={7} rx={2} fill={light} />
      </>
    ),
  },
  savings: {
    label: 'Savings',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M30 11l8-4v9z" fill={deep} />
        <Path d="M12 34h7v8h-7zM28 34h7v8h-7z" fill={deep} />
        <Ellipse cx={24} cy={26} rx={17} ry={13} fill={main} />
        <Rect x={38} y={22} width={7} height={9} rx={3} fill={deep} />
        <Circle cx={34} cy={21} r={2} fill={deep} />
        <Rect x={18} y={16} width={11} height={3} rx={1.5} fill={deep} />
        <Path
          d="M8 25c-4 0-5-3-3-5"
          fill="none"
          stroke={deep}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Circle cx={23} cy={7} r={4.5} fill={light} />
      </>
    ),
  },
  'ellipsis-horizontal': {
    label: 'Other',
    color: '#C9CCD5',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={7} y={17} width={34} height={25} rx={3} fill={main} />
        <Rect x={5} y={11} width={38} height={9} rx={2.5} fill={deep} />
        <Rect x={20.5} y={11} width={7} height={17} rx={1} fill={light} />
      </>
    ),
  },
  'auto-rickshaw': {
    label: 'Auto rickshaw',
    color: '#FFD93D',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M5 25v-8a9 9 0 0 1 9-9h13c7 0 11 5 14 17z" fill={main} />
        <Path d="M10 25v-6a4 4 0 0 1 4-4h7v10zM26 15h2c4 0 6 4 7 10h-9z" fill={light} />
        <Path d="M4 24h35l4 5v7H4z" fill={deep} />
        <Circle cx={12} cy={38} r={5} fill={main} />
        <Circle cx={12} cy={38} r={1.8} fill={deep} />
        <Circle cx={37} cy={38} r={5} fill={main} />
        <Circle cx={37} cy={38} r={1.8} fill={deep} />
      </>
    ),
  },
  train: {
    label: 'Train',
    color: '#9775FA',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M15 39l-5 6M33 39l5 6" stroke={deep} strokeWidth={3.5} strokeLinecap="round" />
        <Rect x={9} y={4} width={30} height={36} rx={8} fill={main} />
        <Rect x={14} y={11} width={20} height={12} rx={2.5} fill={light} />
        <Path d="M9 27h30v4H9z" fill={deep} />
        <Circle cx={16} cy={35} r={2} fill={light} />
        <Circle cx={32} cy={35} r={2} fill={light} />
      </>
    ),
  },
  'two-wheeler': {
    label: 'Two-wheeler',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M31 9h5l5 24" fill="none" stroke={deep} strokeWidth={3.5} strokeLinecap="round" />
        <Path d="M6 24h15c2 5 5 7 10 7l3-10 5 12H10c-4 0-5-4-4-9z" fill={main} />
        <Rect x={5} y={19} width={16} height={6} rx={3} fill={deep} />
        <Circle cx={12} cy={36} r={6} fill={deep} />
        <Circle cx={12} cy={36} r={2.2} fill={light} />
        <Circle cx={39} cy={36} r={6} fill={deep} />
        <Circle cx={39} cy={36} r={2.2} fill={light} />
      </>
    ),
  },
  luggage: {
    label: 'Holiday',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M18 13V8a2.500 2.500 0 0 1 2.500-2.500h7A2.500 2.500 0 0 1 30 8v5"
          fill="none"
          stroke={deep}
          strokeWidth={3}
        />
        <Rect x={8} y={12} width={32} height={28} rx={5} fill={main} />
        <Path d="M14 12h4v28h-4zM30 12h4v28h-4z" fill={deep} />
        <Circle cx={24} cy={26} r={4} fill={light} />
        <Circle cx={15} cy={42} r={2.5} fill={deep} />
        <Circle cx={33} cy={42} r={2.5} fill={deep} />
      </>
    ),
  },
  router: {
    label: 'Internet',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M14 20l-5-13M34 20l5-13" stroke={deep} strokeWidth={3.5} strokeLinecap="round" />
        <Path
          d="M19 13a7 7 0 0 1 10 0M16 8a12 12 0 0 1 16 0"
          fill="none"
          stroke={main}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Rect x={5} y={22} width={38} height={18} rx={5} fill={main} />
        <Circle cx={13} cy={31} r={2.5} fill={light} />
        <Circle cx={21} cy={31} r={2.5} fill={light} />
        <Rect x={28} y={29.5} width={10} height={3} rx={1.5} fill={deep} />
      </>
    ),
  },
  'water-drop': {
    label: 'Water',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 4c9 11 14 17 14 25a14 14 0 0 1-28 0c0-8 5-14 14-25z" fill={main} />
        <Path d="M10 28c5-3 9 3 14 0s9-2 14 0c1 9-6 15-14 15S9 37 10 28z" fill={deep} />
        <Path
          d="M17 24c1-3 2-5 4-7"
          stroke={light}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  'gas-cylinder': {
    label: 'Cooking gas',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M16 13V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
        />
        <Rect x={21} y={8} width={6} height={7} fill={deep} />
        <Rect x={10} y={13} width={28} height={27} rx={9} fill={main} />
        <Rect x={10} y={24} width={28} height={5} fill={light} />
        <Rect x={14} y={39} width={20} height={4.5} rx={2} fill={deep} />
      </>
    ),
  },
  sofa: {
    label: 'Furniture',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M9 24V14a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v10z" fill={main} />
        <Path d="M23 9h2v16h-2z" fill={deep} />
        <Rect x={11} y={23} width={26} height={9} rx={2} fill={light} />
        <Path d="M3 24a4.500 4.500 0 0 1 9 0v6h24v-6a4.500 4.500 0 0 1 9 0v14H3z" fill={deep} />
        <Path d="M8 38h4v5H8zM36 38h4v5h-4z" fill={main} />
      </>
    ),
  },
  laundry: {
    label: 'Laundry',
    color: '#A8E6CF',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={8} y={4} width={32} height={40} rx={5} fill={main} />
        <Path d="M8 13V9a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v4z" fill={deep} />
        <Circle cx={14} cy={8.5} r={1.8} fill={light} />
        <Circle cx={24} cy={28} r={11} fill={deep} />
        <Circle cx={24} cy={28} r={7.5} fill={light} />
        <Path
          d="M16.700 28c3-2.500 5 2 7.500 0s4-1.500 7.200 0a7.500 7.500 0 0 1-14.700 0z"
          fill={main}
        />
      </>
    ),
  },
  salon: {
    label: 'Salon',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M12 5l17 27M36 5 19 32" stroke={main} strokeWidth={5} strokeLinecap="round" />
        <Circle cx={15} cy={37} r={5.5} fill="none" stroke={deep} strokeWidth={4} />
        <Circle cx={33} cy={37} r={5.5} fill="none" stroke={deep} strokeWidth={4} />
        <Circle cx={24} cy={24.5} r={2} fill={light} />
      </>
    ),
  },
  beauty: {
    label: 'Beauty',
    color: '#DDA0DD',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M18 21V11l10-7v17z" fill={main} />
        <Rect x={16} y={19} width={14} height={9} fill={light} />
        <Rect x={13} y={26} width={20} height={18} rx={3} fill={deep} />
        <Rect x={17} y={31} width={3} height={9} rx={1.5} fill={main} />
      </>
    ),
  },
  cake: {
    label: 'Celebrations',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 5c3 4 3 7 0 7s-3-3 0-7z" fill={deep} />
        <Rect x={22.5} y={12} width={3} height={8} fill={light} />
        <Rect x={8} y={19} width={32} height={21} rx={4} fill={main} />
        <Path
          d="M8 23a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v5c-3 4-6 4-8 0-2 4-6 4-8 0-2 4-6 4-8 0-2 4-5 4-8 0z"
          fill={light}
        />
        <Rect x={4} y={38} width={40} height={5} rx={2.5} fill={deep} />
      </>
    ),
  },
  snacks: {
    label: 'Snacks',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 5 42 36c1 2 0 4-2 4H8c-2 0-3-2-2-4z" fill={main} />
        <Path
          d="M6.500 34.500 5.800 36c-1 2 0 5 2.500 5h31.400c2.500 0 3.500-3 2.500-5l-.7-1.500c-9 3.500-26 3.500-35 0z"
          fill={deep}
        />
        <Circle cx={23} cy={19} r={2.5} fill={light} />
        <Circle cx={18} cy={28} r={2.5} fill={light} />
        <Circle cx={29} cy={28} r={2.5} fill={light} />
      </>
    ),
  },
  fruit: {
    label: 'Fruit',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Circle cx={24} cy={28} r={15} fill={main} />
        <Path d="M24 14c0-7 5-10 12-9 0 6-5 10-12 9z" fill={deep} />
        <Path
          d="M24 14c0-3-1-5-3-7"
          stroke={deep}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M14 27c0-4 2-7 5-8"
          stroke={light}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  donation: {
    label: 'Donations',
    color: '#FFA94D',
    draw: ({ main, deep }) => (
      <>
        <Path d="M24 24C10 15 14 5 20 6c2 0 4 2 4 4 0-2 2-4 4-4 6-1 10 9-4 18z" fill={main} />
        <Path
          d="M4 28h9c5 0 7 4 12 4h6a3 3 0 0 1 0 6H20l12 1 9-6c3-1 5 2 3 4L33 44H13l-9-3z"
          fill={deep}
        />
      </>
    ),
  },
  bank: {
    label: 'Bank and loans',
    color: '#C9CCD5',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 5 4 16v4h40v-4z" fill={deep} />
        <Path d="M9 20h6v17H9zM21 20h6v17h-6zM33 20h6v17h-6z" fill={main} />
        <Rect x={4} y={37} width={40} height={6} rx={2} fill={deep} />
        <Circle cx={24} cy={13.5} r={2.5} fill={light} />
      </>
    ),
  },
  investments: {
    label: 'Investments',
    color: '#96CEB4',
    draw: ({ main, deep }) => (
      <>
        <Rect x={6} y={28} width={8} height={15} rx={2.5} fill={main} />
        <Rect x={20} y={22} width={8} height={21} rx={2.5} fill={main} />
        <Rect x={34} y={16} width={8} height={27} rx={2.5} fill={main} />
        <Path
          d="M6 19 18 11l7 4L39 5M31 4.500h8.500V13"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  insurance: {
    label: 'Insurance',
    color: '#9775FA',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M24 24v14a4.500 4.500 0 0 0 9 0"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <Path
          d="M4 26C4 14 13 7 24 7s20 7 20 19c-4-3-9-3-13 0-4-3-10-3-14 0-4-3-9-3-13 0z"
          fill={main}
        />
        <Path d="M17 26c0-9 3-15 7-19 4 4 7 10 7 19-4-3-10-3-14 0z" fill={light} />
        <Circle cx={24} cy={6} r={2.5} fill={deep} />
      </>
    ),
  },
  camera: {
    label: 'Gadgets',
    color: '#C9CCD5',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M16 13l3-5h10l3 5z" fill={deep} />
        <Rect x={4} y={12} width={40} height={28} rx={5} fill={main} />
        <Circle cx={24} cy={26} r={10} fill={deep} />
        <Circle cx={24} cy={26} r={6} fill={light} />
        <Circle cx={37} cy={18} r={2} fill={light} />
      </>
    ),
  },
  tax: {
    label: 'Taxes',
    color: '#96CEB4',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={9} y={4} width={30} height={40} rx={4} fill={main} />
        <Path d="M16 34 32 16" stroke={deep} strokeWidth={3.5} strokeLinecap="round" />
        <Circle cx={17.5} cy={18} r={4} fill={deep} />
        <Circle cx={30.5} cy={32} r={4} fill={deep} />
        <Rect x={17} y={8} width={14} height={3} rx={1.5} fill={light} />
      </>
    ),
  },
  burger: {
    label: 'Fast food',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M6 21C6 12 13 7 24 7s18 5 18 14z" fill={main} />
        <Circle cx={17} cy={14} r={1.6} fill={light} />
        <Circle cx={24} cy={11.5} r={1.6} fill={light} />
        <Circle cx={31} cy={14} r={1.6} fill={light} />
        <Path
          d="M5 22h38c2 3-1 6-4 4-2 3-5 3-7 0-2 3-6 3-8 0-2 3-6 3-8 0-2 3-5 3-7 0-3 2-6-1-4-4z"
          fill={light}
        />
        <Rect x={5} y={28} width={38} height={7} rx={3.5} fill={deep} />
        <Path d="M7 37h34a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z" fill={main} />
      </>
    ),
  },
  'ice-cream': {
    label: 'Ice cream',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M13 25h22L26 43a2.2 2.2 0 0 1-4 0z" fill={deep} />
        <Path d="M19 28l7 9M29 28l-7 9" stroke={light} strokeWidth={2} strokeLinecap="round" />
        <Circle cx={24} cy={16} r={12} fill={main} />
        <Path
          d="M10 22a3.5 3.5 0 0 1 3.5-3.5h21a3.5 3.5 0 0 1 0 7c-2 4-5 4-7 0-2 3-5 3-7 0-2 4-5 4-7 0A3.5 3.5 0 0 1 10 22z"
          fill={main}
        />
        <Path
          d="M17 14c1-3 3-5 6-5.5"
          fill="none"
          stroke={light}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </>
    ),
  },
  drink: {
    label: 'Drinks',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M25 14l3-9h7"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path d="M11 14h26l-3 27a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill={main} />
        <Path d="M12.1 23h23.8l-1.3 12H13.4z" fill={light} />
        <Circle cx={24} cy={29} r={3.8} fill={deep} />
        <Rect x={8} y={12} width={32} height={5.5} rx={2.7} fill={deep} />
      </>
    ),
  },
  bakery: {
    label: 'Bakery',
    color: '#FFEAA7',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M8 22c-6-3-4-14 5-14h22c9 0 11 11 5 14v16a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z"
          fill={deep}
        />
        <Path
          d="M12 20c-5-2-3-8 2-8h20c5 0 7 6 2 8v16a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2z"
          fill={main}
        />
        <Path d="M18 19v7M24 17v9M30 19v7" stroke={light} strokeWidth={3} strokeLinecap="round" />
      </>
    ),
  },
  milk: {
    label: 'Milk',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M12 20l6-11h12l6 11v21a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill={main} />
        <Path d="M12 20l6-11h12l6 11z" fill={deep} />
        <Rect x={17} y={4} width={14} height={6} rx={2} fill={main} />
        <Rect x={12} y={24} width={24} height={14} fill={light} />
        <Path d="M24 25.5c3 3.5 4 5 4 6.5a4 4 0 0 1-8 0c0-1.5 1-3 4-6.5z" fill={deep} />
      </>
    ),
  },
  vegetables: {
    label: 'Vegetables',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M27 21c-4-7-2-13 4-17 4 6 3 12-4 17z" fill={deep} />
        <Path d="M27 21c3-7 9-10 17-7-3 7-10 10-17 7z" fill={deep} />
        <Path d="M18 17c5-4 16 7 12 12-5 6-15 11-22 14-2 1-4-1-3-3 3-7 7-18 13-23z" fill={main} />
        <Path
          d="M15 24l4 4M23 22l3 3M11 33l4 3.5"
          stroke={light}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      </>
    ),
  },
  fish: {
    label: 'Fish and meat',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M20 14c3-5 8-6 12-5 0 4-1 7-3 9z" fill={deep} />
        <Path
          d="M3 25c8-12 23-13 32-3l7-6c1.5-1 3 0 3 2v14c0 2-1.5 3-3 2l-7-6C26 38 11 37 3 25z"
          fill={main}
        />
        <Path
          d="M20 17c3 5 3 11 0 16"
          fill="none"
          stroke={light}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Circle cx={12} cy={23} r={2.2} fill={deep} />
        <Path d="M26 23h3M27 28h3" stroke={deep} strokeWidth={2.5} strokeLinecap="round" />
      </>
    ),
  },
  rent: {
    label: 'Rent',
    color: '#FFD93D',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M21 22l19 19M32 33l5-5M38 39l4.5-4.5"
          stroke={deep}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <Circle cx={16} cy={17} r={12} fill={main} />
        <Circle cx={13} cy={14} r={4} fill={deep} />
        <Path
          d="M22 24c2-1.5 3.5-4 3.5-7"
          fill="none"
          stroke={light}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </>
    ),
  },
  cleaning: {
    label: 'Cleaning',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M10 20C10 2 38 2 38 20" fill="none" stroke={deep} strokeWidth={3.5} />
        <Circle cx={18} cy={17} r={5} fill={light} />
        <Circle cx={27} cy={15} r={6} fill={light} />
        <Path d="M8 22h32l-3 19a3.5 3.5 0 0 1-3.5 3h-19a3.5 3.5 0 0 1-3.5-3z" fill={main} />
        <Rect x={5} y={19} width={38} height={6} rx={3} fill={deep} />
        <Circle cx={20} cy={34} r={3.5} fill={light} />
        <Circle cx={28} cy={31} r={2} fill={light} />
        <Circle cx={28} cy={38} r={2.3} fill={light} />
      </>
    ),
  },
  paint: {
    label: 'Decor',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M36 12h4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H26a2 2 0 0 0-2 2v5"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
        />
        <Rect x={5} y={5} width={31} height={14} rx={4} fill={main} />
        <Rect x={10} y={9} width={14} height={3} rx={1.5} fill={light} />
        <Rect x={19.5} y={28} width={9} height={16} rx={3.5} fill={deep} />
      </>
    ),
  },
  plant: {
    label: 'Plants',
    color: '#96CEB4',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 30V17" stroke={deep} strokeWidth={3} strokeLinecap="round" />
        <Path d="M24 25C12 25 7 18 7 9c11 0 17 6 17 16z" fill={main} />
        <Path d="M24 20c0-10 6-16 17-16 0 10-6 16-17 16z" fill={main} />
        <Path d="M13 14l6 6M35 10l-6 6" stroke={light} strokeWidth={2.5} strokeLinecap="round" />
        <Path d="M13 31h22l-2.5 10a3.5 3.5 0 0 1-3.5 3H19a3.5 3.5 0 0 1-3.5-3z" fill={deep} />
        <Rect x={10} y={28} width={28} height={6} rx={3} fill={deep} />
        <Path d="M20 39h8" stroke={light} strokeWidth={2.5} strokeLinecap="round" />
      </>
    ),
  },
  bicycle: {
    label: 'Bicycle',
    color: '#A8E6CF',
    draw: ({ main, deep, light }) => (
      <>
        <Circle cx={11} cy={32} r={8} fill={light} stroke={main} strokeWidth={3.5} />
        <Circle cx={37} cy={32} r={8} fill={light} stroke={main} strokeWidth={3.5} />
        <Path
          d="M11 32l7-14h14l5 14M17 19l7 13H11M24 32l8-14-2-7h6M18 18l-1.5-4"
          fill="none"
          stroke={deep}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path d="M12.5 13h8" stroke={deep} strokeWidth={4} strokeLinecap="round" />
      </>
    ),
  },
  parking: {
    label: 'Parking',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={21.5} y={32} width={5} height={10} fill={deep} />
        <Rect x={8} y={4} width={32} height={31} rx={8} fill={main} />
        <Path
          d="M19 28V11.5h6a5.3 5.3 0 0 1 0 10.6h-6"
          fill="none"
          stroke={light}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x={13} y={39.5} width={22} height={5} rx={2.5} fill={deep} />
      </>
    ),
  },
  hotel: {
    label: 'Hotel',
    color: '#9775FA',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={6} y={8} width={36} height={24} rx={6} fill={deep} />
        <Rect x={10.5} y={17} width={12} height={10} rx={3} fill={light} />
        <Rect x={25.5} y={17} width={12} height={10} rx={3} fill={light} />
        <Path d="M6 37h5v6H6zM37 37h5v6h-5z" fill={deep} />
        <Rect x={3} y={25} width={42} height={14} rx={4.5} fill={main} />
        <Path d="M10 32h28" stroke={light} strokeWidth={2.5} strokeLinecap="round" />
      </>
    ),
  },
  shoes: {
    label: 'Shoes',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M4 15c0-2 2-3 4-2 3 2 7 1 9-2l11 12c4 4 16 3 16 12v2H4z" fill={main} />
        <Path d="M4 21c5 0 8 4 8 9v7H4z" fill={deep} />
        <Path
          d="M23 17l-4 3.5M27.5 22l-4 3.5"
          stroke={light}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        <Rect x={3} y={34} width={42} height={7} rx={3.5} fill={deep} />
      </>
    ),
  },
  jewellery: {
    label: 'Jewellery',
    color: '#FFD93D',
    draw: ({ main, deep, light }) => (
      <>
        <Circle cx={24} cy={31} r={11} fill="none" stroke={main} strokeWidth={5} />
        <Path d="M17 4h14l6 7-13 12L11 11z" fill={deep} />
        <Path d="M18 11h12l-6 8z" fill={light} />
      </>
    ),
  },
  laptop: {
    label: 'Computer',
    color: '#C9CCD5',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={8} y={7} width={32} height={26} rx={4} fill={deep} />
        <Rect x={12} y={11} width={24} height={17} rx={1.5} fill={light} />
        <Path d="M3 32h42v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill={main} />
        <Rect x={19} y={32} width={10} height={3} rx={1.5} fill={deep} />
      </>
    ),
  },
  medicine: {
    label: 'Medicine',
    color: '#FF6B6B',
    draw: ({ main, deep, light }) => (
      <>
        <G transform="rotate(-45 24 24)">
          <Rect x={4} y={15} width={40} height={18} rx={9} fill={main} />
          <Path d="M24 15h11a9 9 0 0 1 0 18H24z" fill={deep} />
          <Rect x={11} y={19} width={9} height={3} rx={1.5} fill={light} />
        </G>
      </>
    ),
  },
  dentist: {
    label: 'Dentist',
    color: '#A8E6CF',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M24 10c5-5 16-4 17 6 .8 8-3 12-4 20-1 9-7 9-8 1-.7-6-9.3-6-10 0-1 8-7 8-8-1-1-8-4.8-12-4-20 1-10 12-11 17-6z"
          fill={main}
        />
        <Path
          d="M12 19c-.3-4 1.5-6.5 5-7"
          fill="none"
          stroke={light}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Path
          d="M24 10.5c2 2 4 3 7 3.3"
          fill="none"
          stroke={deep}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </>
    ),
  },
  'eye-care': {
    label: 'Eye care',
    color: '#DDA0DD',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M5 26l4-12a3 3 0 0 1 3-2M43 26l-4-12a3 3 0 0 0-3-2M21 27c2-2 4-2 6 0"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <Circle cx={13} cy={29} r={8} fill={light} stroke={main} strokeWidth={4} />
        <Circle cx={35} cy={29} r={8} fill={light} stroke={main} strokeWidth={4} />
        <Path d="M10 29l3-3M32 29l3-3" stroke={deep} strokeWidth={2.3} strokeLinecap="round" />
      </>
    ),
  },
  baby: {
    label: 'Baby',
    color: '#45B7D1',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M19 11c1-2 2-3 2-5a3 3 0 0 1 6 0c0 2 1 3 2 5z" fill={deep} />
        <Rect x={13} y={16} width={22} height={28} rx={6} fill={main} />
        <Path d="M13 27c4-2 7 2 11 0s7-2 11 0v11a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6z" fill={light} />
        <Rect x={14} y={10} width={20} height={7} rx={2.5} fill={deep} />
        <Path d="M30 31h5M30 37h5" stroke={deep} strokeWidth={2.3} strokeLinecap="round" />
      </>
    ),
  },
  toys: {
    label: 'Toys',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <Circle cx={11} cy={13} r={7} fill={deep} />
        <Circle cx={37} cy={13} r={7} fill={deep} />
        <Circle cx={24} cy={26} r={17.5} fill={main} />
        <Ellipse cx={24} cy={32} rx={8.5} ry={6.5} fill={light} />
        <Ellipse cx={24} cy={29.5} rx={3} ry={2.2} fill={deep} />
        <Circle cx={16.5} cy={23} r={2.2} fill={deep} />
        <Circle cx={31.5} cy={23} r={2.2} fill={deep} />
      </>
    ),
  },
  festival: {
    label: 'Festivals',
    color: '#FFD93D',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M24 3c6 8 7.5 11 7.5 14.5a7.5 7.5 0 0 1-15 0C16.5 14 18 11 24 3z" fill={main} />
        <Path
          d="M24 12c2.5 3.5 3.3 4.8 3.3 6.5a3.3 3.3 0 0 1-6.6 0c0-1.7.8-3 3.3-6.5z"
          fill={light}
        />
        <Path d="M4 29h40c0 9-8 15-20 15S4 38 4 29z" fill={deep} />
        <Rect x={3} y={26} width={42} height={5.5} rx={2.7} fill={main} />
        <Circle cx={15} cy={36} r={1.9} fill={light} />
        <Circle cx={24} cy={38} r={1.9} fill={light} />
        <Circle cx={33} cy={36} r={1.9} fill={light} />
      </>
    ),
  },
  tv: {
    label: 'TV',
    color: '#9775FA',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M16 4l8 8 8-8M14 38l-3 5M34 38l3 5"
          fill="none"
          stroke={deep}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x={4} y={11} width={40} height={28} rx={6} fill={main} />
        <Rect x={9} y={16} width={30} height={18} rx={3} fill={light} />
        <Path d="M21 20.5v9l8-4.5z" fill={deep} />
      </>
    ),
  },
  tickets: {
    label: 'Events',
    color: '#FF8C94',
    draw: ({ main, deep, light }) => (
      <>
        <G transform="rotate(-14 24 24)">
          <Path
            d="M7 12h34a3 3 0 0 1 3 3v5a4 4 0 0 0 0 8v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5a4 4 0 0 0 0-8v-5a3 3 0 0 1 3-3z"
            fill={main}
          />
          <Path
            d="M33 15v3M33 22.5v3M33 30v3"
            stroke={light}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
          <Path d="M19 16l2.5 5.2 5.5.8-4 4 1 5.7-5-2.7-5 2.7 1-5.7-4-4 5.5-.8z" fill={deep} />
        </G>
      </>
    ),
  },
  sports: {
    label: 'Sports',
    color: '#FFA94D',
    draw: ({ main, deep, light }) => (
      <>
        <G transform="rotate(40 22 24)">
          <Rect x={20} y={0} width={5} height={17} rx={2.5} fill={deep} />
          <Path
            d="M16 19a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v23a4 4 0 0 1-4 4h-5a4 4 0 0 1-4-4z"
            fill={main}
          />
          <Path d="M22.5 21v18" stroke={light} strokeWidth={2.8} strokeLinecap="round" />
        </G>
        <Circle cx={37} cy={36} r={7} fill={deep} />
        <Path
          d="M33.5 32c2.5 2 3.5 5 3 9"
          fill="none"
          stroke={light}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </>
    ),
  },
  art: {
    label: 'Art and hobbies',
    color: '#DDA0DD',
    draw: ({ main, deep, light }) => (
      <>
        <Path
          d="M24 6C12 6 3 14 3 25s9 18 20 18c4 0 5-3 4-6-1-3 0-5 4-5h5c6 0 9-3 9-8C45 13 36 6 24 6z"
          fill={main}
        />
        <Circle cx={13} cy={21} r={3.3} fill={deep} />
        <Circle cx={22} cy={14} r={3.3} fill={light} />
        <Circle cx={33} cy={16} r={3.3} fill={deep} />
        <Circle cx={14} cy={31} r={3.3} fill={light} />
      </>
    ),
  },
  newspaper: {
    label: 'Newspaper',
    color: '#FFEAA7',
    draw: ({ main, deep, light }) => (
      <>
        <Path d="M34 16h7a3 3 0 0 1 3 3v19a5 5 0 0 1-10 0z" fill={deep} />
        <Path
          d="M7 6h26a3 3 0 0 1 3 3v29c0 2 1 4 3 5H10a6 6 0 0 1-6-6V9a3 3 0 0 1 3-3z"
          fill={main}
        />
        <Rect x={9} y={11} width={22} height={5} rx={2} fill={deep} />
        <Rect x={9} y={20} width={10} height={10} rx={2} fill={light} />
        <Path
          d="M23.5 22h6M23.5 28h6M10.5 35.5h19"
          stroke={light}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      </>
    ),
  },
  card: {
    label: 'Card and EMI',
    color: '#4ECDC4',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={4} y={9} width={40} height={30} rx={5.5} fill={main} />
        <Rect x={4} y={15} width={40} height={7} fill={deep} />
        <Rect x={9} y={28} width={13} height={4} rx={2} fill={light} />
        <Circle cx={33} cy={30} r={4} fill={light} />
        <Circle cx={37} cy={30} r={4} fill={deep} />
      </>
    ),
  },
  cash: {
    label: 'Cash',
    color: '#96CEB4',
    draw: ({ main, deep, light }) => (
      <>
        <Rect x={8} y={16} width={37} height={24} rx={4} fill={deep} />
        <Rect x={3} y={9} width={38} height={25} rx={4} fill={main} />
        <Circle cx={22} cy={21.5} r={8} fill={light} />
        <Path
          d="M19 17.5h6.5M19 20.8h6.5M20 17.5c5.3 0 5.3 6 0 6l4.5 3.8"
          fill="none"
          stroke={deep}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={8.5} cy={21.5} r={1.9} fill={deep} />
        <Circle cx={35.5} cy={21.5} r={1.9} fill={deep} />
      </>
    ),
  },
};

/** The icons as people choose them, under headings. Every icon is in one group. */
export const CATEGORY_ICON_GROUPS: { title: string; icons: string[] }[] = [
  {
    title: 'Food and drink',
    icons: [
      'restaurant',
      'cart',
      'local-cafe',
      'snacks',
      'burger',
      'ice-cream',
      'drink',
      'bakery',
      'milk',
      'vegetables',
      'fruit',
      'fish',
    ],
  },
  {
    title: 'Home and bills',
    icons: [
      'home',
      'rent',
      'flash',
      'water-drop',
      'gas-cylinder',
      'router',
      'phone-portrait',
      'receipt',
      'cleaning',
      'laundry',
      'build',
      'sofa',
      'paint',
      'plant',
    ],
  },
  {
    title: 'Travel',
    icons: [
      'car',
      'two-wheeler',
      'auto-rickshaw',
      'bicycle',
      'directions-bus',
      'train',
      'flight',
      'local-gas-station',
      'parking',
      'luggage',
      'hotel',
    ],
  },
  {
    title: 'Shopping',
    icons: [
      'bag',
      'checkroom',
      'shoes',
      'jewellery',
      'beauty',
      'camera',
      'laptop',
      'card-giftcard',
    ],
  },
  {
    title: 'Health and care',
    icons: ['medkit', 'medicine', 'dentist', 'eye-care', 'fitness-center', 'spa', 'salon'],
  },
  {
    title: 'Family',
    icons: ['child-care', 'baby', 'toys', 'school', 'pets', 'cake', 'festival', 'donation'],
  },
  {
    title: 'Fun',
    icons: [
      'film',
      'tv',
      'tickets',
      'sports-esports',
      'music-note',
      'sports',
      'art',
      'menu-book',
      'newspaper',
    ],
  },
  {
    title: 'Money and work',
    icons: [
      'work',
      'bank',
      'card',
      'cash',
      'savings',
      'investments',
      'insurance',
      'tax',
      'ellipsis-horizontal',
    ],
  },
];
