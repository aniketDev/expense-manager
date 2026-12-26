import type { Session } from '@supabase/supabase-js';
import { useEffect, useState, type ReactNode } from 'react';

import { AuthContext } from '@/hooks/use-auth-context';
import { forgetGroups, restoreGroups } from '@/utils/saved-groups';
import { supabase } from '@/utils/supabase';

/**
 * Holds the signed-in session. `PowerSyncProvider` reacts to it: syncing the user's personal data,
 * and moving a guest's data into the account on sign-in.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Fires once with INITIAL_SESSION after storage is read, then on every change.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === 'SIGNED_OUT') forgetGroups();
      if (session) restoreGroups(session.user.id).then(() => setIsInitialized(true));
      else setIsInitialized(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={{ session, isInitialized }}>{children}</AuthContext>;
}
