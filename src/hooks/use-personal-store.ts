import { useMemo } from 'react';

import { createPersonalStore } from '@/data/personal/store';
import type { PersonalStore } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';

/** Personal data on the phone: the guest's, or the signed-in user's, which syncs with Supabase. */
export function usePersonalStore(): PersonalStore {
  const { session } = useAuthContext();
  const userId = session?.user.id ?? null;
  return useMemo(() => createPersonalStore(userId), [userId]);
}
