import { useCallback, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables, TablesInsert } from '@/types/database.types';
import { showDialog } from '@/utils/dialog';
import { supabase } from '@/utils/supabase';

export type NotificationKind = Exclude<keyof Tables<'notification_settings'>, 'user_id'>;

type Settings = {
  kinds: Record<NotificationKind, boolean>;
  /** Ids of the groups to hear nothing from. */
  muted: string[];
};

/** People without saved settings hear about everything. */
const ALL_ON = { expenses: true, payments: true, budgets: true, invitations: true };

/**
 * What the signed-in user hears about from their groups. Kept in their account, as Supabase
 * decides what to send. `null` until loaded.
 */
export function useGroupNotifications() {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    // Row-level security returns only the user's own.
    const [kinds, muted] = await Promise.all([
      supabase
        .from('notification_settings')
        .select('expenses, payments, budgets, invitations')
        .maybeSingle(),
      supabase.from('muted_groups').select('group_id'),
    ]);
    if (kinds.error || muted.error) {
      setError((kinds.error ?? muted.error)!.message);
      return;
    }
    setSettings({
      kinds: kinds.data ?? ALL_ON,
      muted: muted.data.map(({ group_id }) => group_id),
    });
    setError(null);
  }, [userId]);

  useLoadOnFocus(reload);

  function showFailed() {
    showDialog('Could not save this', 'Check your connection and try again.');
  }

  async function changeKind(kind: NotificationKind, isOn: boolean) {
    if (!userId) return;
    const show = (value: boolean) =>
      setSettings((now) => now && { ...now, kinds: { ...now.kinds, [kind]: value } });
    show(isOn);
    // Leaves the other kinds as they are.
    const change: TablesInsert<'notification_settings'> = { user_id: userId, [kind]: isOn };
    const { error } = await supabase.from('notification_settings').upsert(change);
    if (!error) return;
    show(!isOn);
    showFailed();
  }

  async function changeGroup(groupId: string, isOn: boolean) {
    if (!userId) return;
    const show = (value: boolean) =>
      setSettings((now) => {
        if (!now) return now;
        const others = now.muted.filter((id) => id !== groupId);
        return { ...now, muted: value ? others : [...others, groupId] };
      });
    show(isOn);
    const { error } = isOn
      ? await supabase.from('muted_groups').delete().eq('group_id', groupId)
      : await supabase
          .from('muted_groups')
          .upsert({ user_id: userId, group_id: groupId }, { ignoreDuplicates: true });
    if (!error) return;
    show(!isOn);
    showFailed();
  }

  return { settings, error, reload, changeKind, changeGroup };
}
