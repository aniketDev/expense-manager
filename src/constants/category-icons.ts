import type { MaterialIcons } from '@react-native-vector-icons/material-icons';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

/**
 * Icons a category can have, by the name stored in the database. The default categories are
 * stored with Ionicons names, so those differ from the Material Icons that the app draws.
 */
export const CATEGORY_ICONS: Record<string, { icon: IconName; label: string }> = {
  restaurant: { icon: 'restaurant', label: 'Restaurant' },
  cart: { icon: 'shopping-cart', label: 'Cart' },
  'local-cafe': { icon: 'local-cafe', label: 'Coffee' },
  car: { icon: 'directions-car', label: 'Car' },
  'directions-bus': { icon: 'directions-bus', label: 'Bus' },
  'local-gas-station': { icon: 'local-gas-station', label: 'Fuel' },
  flight: { icon: 'flight', label: 'Flight' },
  home: { icon: 'home', label: 'House' },
  flash: { icon: 'flash-on', label: 'Electricity' },
  build: { icon: 'build', label: 'Repairs' },
  'phone-portrait': { icon: 'smartphone', label: 'Phone' },
  receipt: { icon: 'receipt', label: 'Receipt' },
  bag: { icon: 'shopping-bag', label: 'Shopping bag' },
  checkroom: { icon: 'checkroom', label: 'Clothes' },
  'card-giftcard': { icon: 'card-giftcard', label: 'Gift' },
  film: { icon: 'movie', label: 'Film' },
  'sports-esports': { icon: 'sports-esports', label: 'Games' },
  'music-note': { icon: 'music-note', label: 'Music' },
  'menu-book': { icon: 'menu-book', label: 'Book' },
  medkit: { icon: 'medical-services', label: 'Medical' },
  'fitness-center': { icon: 'fitness-center', label: 'Fitness' },
  spa: { icon: 'spa', label: 'Spa' },
  school: { icon: 'school', label: 'Education' },
  'child-care': { icon: 'child-care', label: 'Children' },
  pets: { icon: 'pets', label: 'Pets' },
  work: { icon: 'work', label: 'Work' },
  savings: { icon: 'savings', label: 'Savings' },
  'ellipsis-horizontal': { icon: 'more-horiz', label: 'Other' },
};

export function getCategoryIcon(name: string | undefined): IconName {
  return (name && CATEGORY_ICONS[name]?.icon) || 'category';
}
