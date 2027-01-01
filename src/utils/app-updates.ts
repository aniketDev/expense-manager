import { requireOptionalNativeModule } from 'expo';
import type * as ExpoUpdates from 'expo-updates';

/** Over-the-air updates, or `null` in development builds made before they were added. */
export const Updates: typeof ExpoUpdates | null = requireOptionalNativeModule('ExpoUpdates')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- importing it breaks without it
    require('expo-updates')
  : null;

/** The phone looks for an update when the app starts; coming back to it looks again after this. */
const CHECK_AGAIN_MS = 30 * 60 * 1000;
let lastCheck = Date.now();

/** Downloads a new update if there is one. Never throws, as the next check can do it. */
export async function checkForUpdate() {
  if (!Updates?.isEnabled || Date.now() - lastCheck < CHECK_AGAIN_MS) return;
  lastCheck = Date.now();
  try {
    const { isAvailable } = await Updates.checkForUpdateAsync();
    if (isAvailable) await Updates.fetchUpdateAsync();
  } catch {
    // Usually offline.
  }
}
