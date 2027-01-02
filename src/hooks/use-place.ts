import { useState } from 'react';

import { PERSONAL } from '@/components/add-to-row';
import { ALL } from '@/components/place-switcher';
import { useGroups } from '@/hooks/use-groups';

/** Whose spending a tab shows: it starts with the user's personal expenses. */
export function usePlace() {
  const { groups } = useGroups();
  const [chosen, setPlace] = useState(PERSONAL);
  const group = groups?.find(({ id }) => id === chosen);
  // Back to Personal if the group is gone, or the user signed out.
  const place = group || (chosen === ALL && groups?.length) ? chosen : PERSONAL;

  return { place, setPlace, group, groups: groups ?? [] };
}
