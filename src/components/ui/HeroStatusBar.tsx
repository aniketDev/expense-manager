import { useIsFocused } from 'expo-router';
import { StatusBar } from 'react-native';

/**
 * Dark status bar icons, for a screen with a pale top in both modes. Only while the screen is in
 * front: it stays mounted under the next one, whose top may be dark.
 */
export function HeroStatusBar() {
  return useIsFocused() ? <StatusBar barStyle="dark-content" /> : null;
}
