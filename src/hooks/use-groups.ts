import { useCallback, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { sortMembers } from '@/utils/group';
import { loadAll, MAX_ROWS } from '@/utils/load-all';
import { groupSpent } from '@/utils/group-spending';
import { getSavedGroups, saveGroups } from '@/utils/saved-groups';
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

const EXPENSE_COLUMNS =
  'amount, expense_date, paid_by, shares:group_expense_shares(member_id, amount)';
const SETTLEMENT_COLUMNS = 'from_member, to_member, amount';

/** Everything in a group with more than fits in the list's own request. */
async function loadGroupRows(groupId: string) {
  const [expenses, settlements] = await Promise.all([
    loadAll((first, last) =>
      supabase
        .from('group_expenses')
        .select(`id, ${EXPENSE_COLUMNS}`)
        .eq('group_id', groupId)
        .order('id')
        .range(first, last),
    ),
    loadAll((first, last) =>
      supabase
        .from('group_settlements')
        .select(`id, ${SETTLEMENT_COLUMNS}`)
        .eq('group_id', groupId)
        .order('id')
        .range(first, last),
    ),
  ]);
  if (!expenses.data || !settlements.data) return null;
  return { expenses: expenses.data, settlements: settlements.data };
}

/** A group for lists. */
export type GroupSummary = Group & {
  /** Towards its budget. */
  spent: number;
  /** What the group owes the user, or what they owe it when negative. */
  balance: number;
};

/**
 * The groups the signed-in user is in, newest first, reloaded whenever the screen gains focus.
 * Starts with the ones kept on the phone from last time.
 */
export function useGroups() {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // `null` until the first successful load, unless some were kept.
  const [groups, setGroups] = useState<GroupSummary[] | null>(() => getSavedGroups(userId));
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
      .select(
        `${GROUP_COLUMNS}, expenses:group_expenses(${EXPENSE_COLUMNS}), settlements:group_settlements(${SETTLEMENT_COLUMNS})`,
      )
      .order('created_at', { ascending: false });

    if (data) {
      const complete = await Promise.all(
        data.map(async (group) => {
          const isCut = Math.max(group.expenses.length, group.settlements.length) >= MAX_ROWS;
          if (!isCut) return group;
          const rows = await loadGroupRows(group.id);
          return rows && { ...group, ...rows };
        }),
      );
      // Better the last balances, or none, than wrong ones.
      if (!complete.every((group) => !!group)) {
        setError('Could not load all of your groups. Try again.');
        return;
      }
      const loaded = complete.map(({ expenses, settlements, ...group }) => {
        const me = group.members.find((member) => member.user_id === userId);
        const balances = computeBalances(expenses, settlements);
        return {
          ...group,
          members: sortMembers(group.members, userId),
          spent: groupSpent(group.budget_period, expenses),
          balance: fromPaise((me && balances.get(me.id)) ?? 0),
        };
      });
      saveGroups(userId, loaded);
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
