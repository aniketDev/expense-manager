import AsyncStorage from '@react-native-async-storage/async-storage';
import { PowerSyncContext, SyncStreamConnectionMethod } from '@powersync/react-native';
import { useEffect, useState, type ReactNode } from 'react';

import {
  accountHasExpenses,
  clearGuestData,
  getGuestData,
  moveGuestData,
} from '@/data/personal/move-guest-data';
import { resetGuestSeeding } from '@/data/personal/store';
import { useAuthContext } from '@/hooks/use-auth-context';
import { PersonalSyncContext } from '@/hooks/use-personal-sync';
import { authenticator, POWERSYNC_URL, powersync } from '@/powersync/database';
import { uploadToSupabase } from '@/powersync/supabase-uploader';
import { describeRejection, onUploadRejected } from '@/powersync/upload-rejections';
import { showDialog } from '@/utils/dialog';

// Whose synced rows the database holds, kept across restarts.
const OWNER_KEY = 'spendnest.powersync-owner';
// Set when that person chose not to add the guest's data, so that they are asked only once.
const KEEP_APART_KEY = 'spendnest.keep-guest-data-apart';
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

/** Asks whether to add the guest's data to an account that has expenses of its own. */
function askToAdd(expenses: number, email: string | undefined) {
  const what = expenses > 0 ? countExpenses(expenses) : 'your budgets and categories';
  return new Promise<boolean>((resolve) =>
    showDialog(
      `Add ${what} from this phone?`,
      `You recorded ${expenses === 1 ? 'it' : 'them'} before signing in. ${email ?? 'This account'} already has expenses, and nothing in it is replaced. If you choose Not now, you can add ${expenses === 1 ? 'it' : 'them'} later from your profile.`,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Add', onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );
}

const countExpenses = (count: number) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;

type MoveOptions = {
  userId: string;
  /** Called once the account's rows are here. The guest's data stays apart if it gives `false`. */
  shouldAdd?: () => Promise<boolean>;
};

/** Moves the guest's data into the account, telling the user how it went. Never throws. */
async function moveGuestDataOrWarn({ userId, shouldAdd }: MoveOptions) {
  try {
    await waitForAccountData();
    if (shouldAdd && !(await shouldAdd())) {
      await AsyncStorage.setItem(KEEP_APART_KEY, userId);
      return;
    }
    const count = await moveGuestData(userId);
    if (count > 0) {
      showDialog(
        'Expenses added to your account',
        `${countExpenses(count)} from this phone ${count === 1 ? 'is' : 'are'} now saved in your account.`,
        undefined,
        { picture: 'bird' },
      );
    }
  } catch (error) {
    showDialog(
      'Could not add your expenses to your account',
      `They are still on this phone, and we will try again the next time you open the app. ${error instanceof Error ? error.message : ''}`,
    );
  }
}

/**
 * Keeps the PowerSync database in step with sign-in. While a user is signed in it syncs their
 * personal data both ways; changes Supabase refuses are undone on the phone and explained. On
 * sign-in, a guest's data moves into the account; if the account has expenses, the person is asked
 * first. Data that was not moved stays on the phone, also after signing out. On sign-out, or when a different person signs in,
 * the last person's rows are cleared, so they never stay on the phone for the next. Guests never
 * connect.
 */
export function PowerSyncProvider({ children }: { children: ReactNode }) {
  const { session, isInitialized } = useAuthContext();
  const userId = session?.user.id ?? null;
  const email = session?.user.email;
  const [isMovingGuestData, setIsMovingGuestData] = useState(false);
  const [guestDataLeft, setGuestDataLeft] = useState<{ expenses: number } | null>(null);

  useEffect(() => {
    if (!isInitialized) return;
    queue = queue
      .then(async () => {
        const owner = await AsyncStorage.getItem(OWNER_KEY);
        if (owner !== userId) {
          // Forget the last person's synced rows. Checking the saved owner also covers an app
          // closed before a sign-out finished clearing. The guest's tables are kept: they are
          // empty unless their data never made it into the account.
          await powersync.disconnectAndClear({ clearLocal: false });
          await AsyncStorage.removeItem(KEEP_APART_KEY);
          setGuestDataLeft(null);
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

        const guestData = await getGuestData();
        if (guestData) {
          if ((await AsyncStorage.getItem(KEEP_APART_KEY)) !== userId) {
            setIsMovingGuestData(true);
            await moveGuestDataOrWarn({
              userId,
              shouldAdd: async () =>
                !(await accountHasExpenses()) || askToAdd(guestData.expenses, email),
            });
            setIsMovingGuestData(false);
          }
          setGuestDataLeft(await getGuestData());
        } else {
          // Only the default categories, which the account has already.
          await clearGuestData();
        }
      })
      .catch((error) => console.warn('PowerSync connection failed', error));
  }, [isInitialized, userId, email]);

  function addGuestData() {
    if (!userId) return;
    queue = queue
      .then(async () => {
        // The person may have signed out while this waited its turn.
        if ((await AsyncStorage.getItem(OWNER_KEY)) !== userId) return;
        setIsMovingGuestData(true);
        await moveGuestDataOrWarn({ userId });
        setIsMovingGuestData(false);
        setGuestDataLeft(await getGuestData());
      })
      .catch((error) => console.warn('Adding guest data failed', error));
  }

  useEffect(
    () =>
      onUploadRejected((rejection) => showDialog('Change not saved', describeRejection(rejection))),
    [],
  );

  return (
    <PowerSyncContext.Provider value={powersync}>
      <PersonalSyncContext value={{ isMovingGuestData, guestDataLeft, addGuestData }}>
        {children}
      </PersonalSyncContext>
    </PowerSyncContext.Provider>
  );
}
