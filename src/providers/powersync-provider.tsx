import AsyncStorage from '@react-native-async-storage/async-storage';
import { PowerSyncContext, SyncStreamConnectionMethod } from '@powersync/react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';

import { clearGuestData, hasGuestData, moveGuestData } from '@/data/personal/move-guest-data';
import { resetGuestSeeding } from '@/data/personal/store';
import { useAuthContext } from '@/hooks/use-auth-context';
import { PersonalSyncContext } from '@/hooks/use-personal-sync';
import { authenticator, POWERSYNC_URL, powersync } from '@/powersync/database';
import { uploadToSupabase } from '@/powersync/supabase-uploader';
import { describeRejection, onUploadRejected } from '@/powersync/upload-rejections';

// Whose synced rows the database holds, kept across restarts.
const OWNER_KEY = 'spendnest.powersync-owner';
// How long to wait for the account's rows before moving a guest's data into it.
const FIRST_SYNC_TIMEOUT_MS = 30_000;

// Changes run one after another, so a quick sign-out and sign-in can't interleave.
let queue: Promise<void> = Promise.resolve();

async function waitForAccountData() {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), FIRST_SYNC_TIMEOUT_MS);
  try {
    await powersync.waitForFirstSync(timeout.signal);
  } finally {
    clearTimeout(timer);
  }
  if (!powersync.currentStatus.hasSynced) {
    throw new Error('Could not reach your account. Check your connection.');
  }
}

/** Moves the guest's data into the account, telling the user how it went. Never throws. */
async function moveGuestDataOrWarn(userId: string) {
  try {
    await waitForAccountData();
    const count = await moveGuestData(userId);
    if (count > 0) {
      Alert.alert(
        'Expenses added to your account',
        `${count} ${count === 1 ? 'expense' : 'expenses'} from this phone ${count === 1 ? 'is' : 'are'} now saved in your account.`,
      );
    }
  } catch (error) {
    Alert.alert(
      'Could not add your expenses to your account',
      `They are still on this phone, and we will try again the next time you open the app. ${error instanceof Error ? error.message : ''}`,
    );
  }
}

/**
 * Keeps the PowerSync database in step with sign-in. While a user is signed in it syncs their
 * personal data both ways; changes Supabase refuses are undone on the phone and explained. On
 * sign-in, a guest's data moves into the account. On sign-out, or when a different person signs in,
 * the last person's rows are cleared, so they never stay on the phone for the next. Guests never
 * connect.
 */
export function PowerSyncProvider({ children }: { children: ReactNode }) {
  const { session, isInitialized } = useAuthContext();
  const userId = session?.user.id ?? null;
  const [isMovingGuestData, setIsMovingGuestData] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;
    queue = queue
      .then(async () => {
        const owner = await AsyncStorage.getItem(OWNER_KEY);
        if (owner !== userId) {
          // Forget the last person's synced rows. Checking the saved owner also covers an app
          // closed before a sign-out finished clearing. Signing in keeps the guest's tables so
          // their data can move into the account; signing out starts a fresh guest mode.
          await powersync.disconnectAndClear({ clearLocal: !userId });
          if (!userId) resetGuestSeeding();
          if (userId) await AsyncStorage.setItem(OWNER_KEY, userId);
          else await AsyncStorage.removeItem(OWNER_KEY);
        }
        // The same person keeps their rows, so the app opens with them even offline.
        authenticator.invalidateCredentials();
        if (!userId) return;

        // Returns once syncing has started; rows arrive in the background. Android doesn't
        // deliver PowerSync's HTTP stream, so sync over a WebSocket.
        await powersync.connect({
          powerSyncEndpoint: POWERSYNC_URL,
          authenticator,
          upload: uploadToSupabase,
          connectionMethod: SyncStreamConnectionMethod.WEB_SOCKET,
        });

        if (await hasGuestData()) {
          setIsMovingGuestData(true);
          await moveGuestDataOrWarn(userId);
          setIsMovingGuestData(false);
        } else {
          // Only the default categories, which the account has already.
          await clearGuestData();
        }
      })
      .catch((error) => console.warn('PowerSync connection failed', error));
  }, [isInitialized, userId]);

  useEffect(
    () =>
      onUploadRejected((rejection) =>
        Alert.alert('Change not saved', describeRejection(rejection)),
      ),
    [],
  );

  return (
    <PowerSyncContext.Provider value={powersync}>
      <PersonalSyncContext value={{ isMovingGuestData }}>{children}</PersonalSyncContext>
    </PowerSyncContext.Provider>
  );
}
