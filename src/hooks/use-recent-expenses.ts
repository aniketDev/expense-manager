import { useCallback, useState } from 'react';

import type { Expense } from '@/data/personal/types';
import { loadRecentGroupExpenses, type GroupExpense } from '@/hooks/use-group-expenses';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';

const SHOWN = 6;

/*
 * Recent expenses, to fill in a new one with a tap. Empty until they load: they are only a
 * shortcut, so errors aren't shown either. Nothing is loaded unless `isNeeded`.
 */

/** The user's own. */
export function useRecentExpenses(isNeeded: boolean) {
  const store = usePersonalStore();
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const load = useCallback(async () => {
    if (!isNeeded) return;
    const { data } = await store.recentExpenses(SHOWN);
    if (data) setExpenses(data);
  }, [store, isNeeded]);
  useLoadOnFocus(load);

  return expenses;
}

/** A group's, whoever added them. */
export function useRecentGroupExpenses(groupId: string, isNeeded: boolean) {
  const [expenses, setExpenses] = useState<GroupExpense[]>([]);

  const load = useCallback(async () => {
    if (!isNeeded) return;
    const expenses = await loadRecentGroupExpenses(groupId, SHOWN);
    if (expenses) setExpenses(expenses);
  }, [groupId, isNeeded]);
  useLoadOnFocus(load);

  return expenses;
}
