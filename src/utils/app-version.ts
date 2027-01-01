import Constants from 'expo-constants';

import { Updates } from '@/utils/app-updates';
import { formatTime } from '@/utils/date';

/**
 * The app's version and when its code was made, such as "Version 1.0.0, updated 1 January, 9:30 pm".
 * That is the last over-the-air update in use, or the build itself if there was none since.
 */
export function describeAppVersion() {
  const version = `Version ${Constants.expoConfig?.version ?? '1.0.0'}`;
  // Development builds run the code on the computer, which has no such date.
  const date = Updates?.createdAt;
  if (!date) return version;

  const day = date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
  return `${version}, updated ${day}, ${formatTime(date)}`;
}
