import { useMemo } from 'react';

import { createCloudStore } from '@/data/personal/cloud';
import { localStore } from '@/data/personal/local';
import type { PersonalStore } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';

/** Where personal data lives: on the phone for guests, in Supabase once signed in. */
export function usePersonalStore(): PersonalStore {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  return useMemo(() => (userId ? createCloudStore(userId) : localStore), [userId]);
}
