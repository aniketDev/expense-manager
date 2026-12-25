import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import type { Database } from '@/types/database.types';

/** How long to wait for Supabase before giving up. */
const TIMEOUT_MS = 20_000;

/** An error that both Supabase clients show readably: the database client shows `name: message`,
 *  sign-in shows `msg`. */
function readableError(title: string) {
  return Object.assign(new Error('check your connection and try again.'), {
    name: title,
    msg: `${title}. Check your connection and try again.`,
  });
}

/**
 * `fetch` with a time limit and readable errors. React Native on Android waits forever for a reply
 * on a connection that dropped, which left buttons spinning, and reports a request that can't be
 * sent as a raw Java error ("fetch failed: java.net.UnknownHostException: …").
 */
const fetchWithReadableErrors: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  // Still honour a caller's own cancellation.
  const callerSignal = init?.signal;
  const onCallerAbort = () => controller.abort();
  if (callerSignal?.aborted) controller.abort();
  callerSignal?.addEventListener('abort', onCallerAbort);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut) throw readableError('The connection timed out');
    // The caller cancelled it, which Supabase handles itself.
    if (callerSignal?.aborted) throw error;
    // HTTP errors come back as responses, so a rejection means the request could not complete.
    throw readableError('No internet connection');
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
};

export const supabase = createClient<Database>(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_KEY!,
  {
    global: { fetch: fetchWithReadableErrors },
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Only refresh tokens while the app is in the foreground.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

/**
 * A separate, in-memory client for resetting a password. Checking the emailed code signs the user
 * in, and on the main client that would open the app before they had chosen a new password.
 */
export function createRecoveryClient() {
  return createClient<Database>(
    process.env.EXPO_PUBLIC_SUPABASE_URL!,
    process.env.EXPO_PUBLIC_SUPABASE_KEY!,
    {
      global: { fetch: fetchWithReadableErrors },
      auth: {
        storageKey: 'password-recovery',
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );
}
