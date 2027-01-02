import { getNetworkStateAsync } from 'expo-network';
import { useState, type ReactNode } from 'react';

import { PERSONAL, type AddTo, type ExpenseDraft } from '@/components/add-to-row';
import { ExpenseForm } from '@/components/expense-form';
import { GroupExpenseForm } from '@/components/group-expense-form';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useGroups, type Group } from '@/hooks/use-groups';
import { isOffline } from '@/hooks/use-is-offline';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { warnIfOverBudget } from '@/utils/budget-warning';
import { showDialog } from '@/utils/dialog';
import { supabase } from '@/utils/supabase';

type Props = {
  /** The group the expense is in, or `null` for a personal one. */
  group: Group | null;
  /** Whether it can go somewhere else. */
  canMove: boolean;
  /** Deletes the expense from where it is now, once it has been saved in its new place. */
  onRemove: () => PromiseLike<{ error: { message: string } | null }>;
  /**
   * The form for the expense where it is now. Give it both: the places it can move to, and what was
   * changed before going to another place and back.
   */
  children: (addTo: AddTo | undefined, draft: ExpenseDraft | undefined) => ReactNode;
};

/**
 * Editing an expense, which can also move it between Personal and the user's groups. Each place
 * has its own table, so moving saves a new expense first and then deletes the old one: if that
 * fails there are two, never none.
 */
export function EditExpense({ group, canMove, onRemove, children }: Props) {
  const from = group?.id ?? PERSONAL;
  const store = usePersonalStore();
  const { session } = useAuthContext();
  const { groups } = useGroups();
  const [chosen, setChosen] = useState(from);
  const [draft, setDraft] = useState<ExpenseDraft>();

  const target = groups?.find(({ id }) => id === chosen);
  // Stays where it is if the chosen group is gone.
  const place = target || chosen === PERSONAL ? chosen : from;
  const addTo: AddTo | undefined =
    canMove && groups?.length
      ? {
          places: [{ id: PERSONAL, name: 'Personal' }, ...groups],
          value: place,
          from,
          onChange: (id, draft) => {
            setDraft(draft);
            setChosen(id);
          },
        }
      : undefined;

  if (!addTo || place === from) return children(addTo, draft);

  async function confirmMove() {
    const network = await getNetworkStateAsync().catch(() => null);
    if (network && isOffline(network)) {
      showDialog('You are offline', 'Moving an expense to or from a group needs a connection.');
      return false;
    }
    // Nobody else notices when it leaves Personal, or a group of one.
    if (!group || group.members.length < 2) return true;

    const { count } = await supabase
      .from('group_settlements')
      .select('id', { count: 'exact', head: true })
      .eq('group_id', group.id);
    const payments = count
      ? '\n\nPayments already recorded there stay, so check who owes what afterwards.'
      : '';
    return new Promise<boolean>((resolve) =>
      showDialog(
        target ? `Move this to ${target.name}?` : `Remove this from ${group.name}?`,
        (target
          ? `Everyone’s balances in ${group.name} change, and it is split again in ${target.name}.`
          : 'Everyone’s balances change, and only you will see it.') + payments,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Move', onPress: () => resolve(true) },
        ],
      ),
    );
  }

  async function removeOld() {
    const { error } = await onRemove();
    if (!error) return;
    showDialog(
      'This expense is now in two places',
      `It was saved in ${target?.name ?? 'Personal'}, but could not be deleted from ${group?.name ?? 'Personal'}. Delete it there, so that it isn’t counted twice.\n\n${error.message}`,
    );
  }

  if (!target || !session) {
    return (
      <ExpenseForm
        title="Edit expense"
        addTo={addTo}
        draft={draft}
        onConfirm={confirmMove}
        onSave={async (fields) => {
          const result = await store.addExpense(fields);
          if (!result.error) {
            await removeOld();
            // Not awaited: the form closes while the check runs.
            warnIfOverBudget(store, fields);
          }
          return result;
        }}
      />
    );
  }
  return (
    <GroupExpenseForm
      // Each group has its own members and categories.
      key={target.id}
      title="Edit expense"
      group={target}
      userId={session.user.id}
      addTo={addTo}
      draft={draft}
      onConfirm={confirmMove}
      onAdded={removeOld}
    />
  );
}
