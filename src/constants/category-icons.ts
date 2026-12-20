import type { MaterialIcons } from '@react-native-vector-icons/material-icons';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

/** The default categories are stored with Ionicons names; the app draws Material Icons. */
const CATEGORY_ICONS: Record<string, IconName> = {
  restaurant: 'restaurant',
  car: 'directions-car',
  home: 'home',
  cart: 'shopping-cart',
  film: 'movie',
  medkit: 'medical-services',
  bag: 'shopping-bag',
  'phone-portrait': 'smartphone',
  flash: 'flash-on',
  'ellipsis-horizontal': 'more-horiz',
};

export function getCategoryIcon(name: string | undefined): IconName {
  return (name && CATEGORY_ICONS[name]) || 'category';
}
