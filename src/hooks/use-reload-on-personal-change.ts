import { useEffect } from 'react';

import { PERSONAL_TABLES } from '@/data/personal/store';
import { powersync } from '@/powersync/database';

/**
 * Calls `reload` when personal data changes on the phone: a change saved here, or one that synced
 * down from another device. Wrap `reload` in `useCallback`.
 */
export function useReloadOnPersonalChange(reload: () => Promise<void>) {
  useEffect(
    () =>
      powersync.onChangeWithCallback(
        { onChange: () => void reload() },
        { tables: PERSONAL_TABLES, throttleMs: 300 },
      ),
    [reload],
  );
}
