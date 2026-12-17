import type { Session } from '@supabase/supabase-js';
import { useEffect, useState, type ReactNode } from 'react';

import { AuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/utils/supabase';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Fires once with INITIAL_SESSION after storage is read, then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setIsInitialized(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={{ session, isInitialized }}>{children}</AuthContext>;
}
