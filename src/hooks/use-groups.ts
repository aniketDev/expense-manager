import { useCallback, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { sortMembers } from '@/utils/group';
import { groupSpent } from '@/utils/group-spending';
import { computeBalances, fromPaise } from '@/utils/split';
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

/** A group for lists. */
export type GroupSummary = Group & {
  /** Towards its budget. */
  spent: number;
  /** What the group owes the user, or what they owe it when negative. */
  balance: number;
};

/** The last groups loaded, so that a screen opened next shows them straight away. */
let lastLoaded: { userId: string; groups: GroupSummary[] } | null = null;

/** The groups the signed-in user is in, newest first, reloaded whenever the screen gains focus. */
export function useGroups() {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // `null` until the first successful load.
  const [groups, setGroups] = useState<GroupSummary[] | null>(() =>
    lastLoaded && lastLoaded.userId === userId ? lastLoaded.groups : null,
  );
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) {
      // Signed out: forget the last user's groups.
      lastLoaded = null;
      setGroups(null);
      setError(null);
      return;
    }
    // Row-level security returns only the user's own groups.
    const { data, error } = await supabase
      .from('groups')
      .select(
        `${GROUP_COLUMNS}, expenses:group_expenses(amount, expense_date, paid_by, shares:group_expense_shares(member_id, amount)), settlements:group_settlements(from_member, to_member, amount)`,
      )
      .order('created_at', { ascending: false });

    if (data) {
      const loaded = data.map(({ expenses, settlements, ...group }) => {
        const me = group.members.find((member) => member.user_id === userId);
        const balances = computeBalances(expenses, settlements);
        return {
          ...group,
          members: sortMembers(group.members, userId),
          spent: groupSpent(group.budget_period, expenses),
          balance: fromPaise((me && balances.get(me.id)) ?? 0),
        };
      });
      lastLoaded = { userId, groups: loaded };
      setGroups(loaded);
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
