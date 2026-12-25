import { PowerSyncDatabase } from '@powersync/react-native';
import { LogBox } from 'react-native';

import { AppSchema } from '@/powersync/schema';
import { SupabaseAuthenticator } from '@/powersync/supabase-authenticator';

/** The single PowerSync database. Only one instance may use a database file. */
export const powersync = new PowerSyncDatabase({
  schema: AppSchema,
  database: { dbFilename: 'powersync.db' },
});

export const authenticator = new SupabaseAuthenticator();

export const POWERSYNC_URL = process.env.EXPO_PUBLIC_POWERSYNC_URL!;

// While offline, PowerSync logs a connection error every few seconds as it retries. Keep them in
// the logs but out of the development error overlay, which would cover the screen.
LogBox.ignoreLogs([
  '[PowerSync]: Sync error',
  '[PowerSync]: Failed to connect WebSocket',
  '[PowerSync]: Could not POST streaming',
]);
