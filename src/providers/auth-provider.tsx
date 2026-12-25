import type { Session } from '@supabase/supabase-js';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';

import { moveGuestData } from '@/data/personal/move-guest-data';
import { AuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/utils/supabase';

/** Moves the guest's data, telling the user how it went. Never throws. */
async function moveGuestDataOrWarn(userId: string) {
  try {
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isMovingGuestData, setIsMovingGuestData] = useState(false);

  // The newest session from Supabase, which is only shown once the guest's data has moved.
  const latest = useRef<Session | null>(null);
  // The user whose sign-in has had its guest data moved, and the move in progress.
  const movedFor = useRef<string | null>(null);
  const moving = useRef<{ userId: string; done: Promise<void> } | null>(null);

  useEffect(() => {
    async function apply() {
      const userId = latest.current?.user.id ?? null;
      if (!userId) movedFor.current = null;
      if (userId && movedFor.current !== userId) {
        if (moving.current?.userId !== userId) {
          setIsMovingGuestData(true);
          const done = moveGuestDataOrWarn(userId).finally(() => setIsMovingGuestData(false));
          moving.current = { userId, done };
        }
        await moving.current.done;
        movedFor.current = userId;
      }
      setSession(latest.current);
      setIsInitialized(true);
    }

    // Fires once with INITIAL_SESSION after storage is read, then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      latest.current = session;
      // Supabase calls made inside this callback can deadlock, so move the data afterwards.
      setTimeout(apply, 0);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext value={{ session, isInitialized, isMovingGuestData }}>{children}</AuthContext>
  );
}
