import { useCallback, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { sortMembers } from '@/utils/group';
import { groupSpent } from '@/utils/group-spending';
import { supabase } from '@/utils/supabase';

export type GroupMember = Pick<
  Tables<'group_members'>,
  'id' | 'display_name' | 'email' | 'user_id' | 'invite_declined'
>;

export type Group = Pick<
  Tables<'groups'>,
  'id' | 'name' | 'created_by' | 'budget_period' | 'budget_amount'
> & { members: GroupMember[] };

const GROUP_COLUMNS =
  'id, name, created_by, budget_period, budget_amount, members:group_members(id, display_name, email, user_id, invite_declined)';

/** A group with what it has spent towards its budget, for lists. */
export type GroupSummary = Group & { spent: number };

/** The groups the signed-in user is in, newest first, reloaded whenever the screen gains focus. */
export function useGroups() {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // `null` until the first successful load.
  const [groups, setGroups] = useState<GroupSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) {
      // Signed out: forget the last user's groups.
      setGroups(null);
      setError(null);
      return;
    }
    // Row-level security returns only the user's own groups.
    const { data, error } = await supabase
      .from('groups')
      .select(`${GROUP_COLUMNS}, expenses:group_expenses(amount, expense_date)`)
      .order('created_at', { ascending: false });

    if (data) {
      setGroups(
        data.map(({ expenses, ...group }) => ({
          ...group,
          members: sortMembers(group.members, userId),
          spent: groupSpent(group.budget_period, expenses),
        })),
      );
    }
    setError(error?.message ?? null);
  }, [userId]);

  useLoadOnFocus(reload);

  return { groups, error, reload };
}

/** One group and its members, reloaded whenever the screen gains focus. */
export function useGroup(id: string) {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // `null` until the first successful load, or once the group is gone.
  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('groups')
      .select(GROUP_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      setError(error.message);
      return;
    }
    if (!data) {
      setGroup(null);
      setError('This group was deleted, or you are no longer in it.');
      return;
    }
    setGroup({ ...data, members: sortMembers(data.members, userId) });
    setError(null);
  }, [id, userId]);

  useLoadOnFocus(reload);

  return { group, error, reload, userId, isOwner: !!group && group.created_by === userId };
}
