import { useCallback, useState } from 'react';

import type { Expense } from '@/data/personal/types';
import { useBankMessages, type AddedExpense } from '@/hooks/use-bank-messages';
import { useCategories } from '@/hooks/use-categories';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import type { FoundPayment } from '@/utils/bank-message';
import { toDateString } from '@/utils/date';
import { merchantKey, type KnownMerchant } from '@/utils/merchant';
import { skipReminderToday } from '@/utils/reminder';
import { supabase } from '@/utils/supabase';

/** More expenses than anyone adds in the days that are looked at. */
const MOST_EXPENSES = 5000;

/** A payment with what is known about it from earlier expenses. */
export type PaymentToReview = FoundPayment & {
  key: string;
  /** `YYYY-MM-DD` */
  day: string;
  /** Written the way it was before, if this merchant was used before. */
  merchant: string;
  isKnownMerchant: boolean;
  /** The category this merchant had last time. */
  usualCategoryId: string | null;
  /** The chosen category, else the usual one. */
  categoryId: string | null;
  /** An expense of the same amount on the same day, which may be this payment. */
  maybeAdded: Expense | undefined;
};

/** Payments waiting for a review, and what can be done with them. */
export function useBankReview() {
  const store = usePersonalStore();
  const { payments, recordAction, takeBackAction, actions } = useBankMessages();
  const { categories, error: categoriesError, reload: reloadCategories } = useCategories(true);
  const [known, setKnown] = useState<{ merchants: KnownMerchant[]; expenses: Expense[] }>();
  const [chosen, setChosen] = useState<Record<string, string>>({});

  // The first day among the payments; the day in a message can be before it arrived.
  const from = payments.map(({ paidAt }) => toDateString(paidAt)).sort()[0] as string | undefined;

  const load = useCallback(async () => {
    const [merchants, expenses] = await Promise.all([
      store.knownMerchants(),
      from
        ? store.searchExpenses(
            { text: '', textCategoryIds: [], categoryId: null, from, to: null },
            0,
            MOST_EXPENSES,
          )
        : null,
    ]);
    // Only suggestions, so the review works without them.
    setKnown({ merchants: merchants.data ?? [], expenses: expenses?.data ?? [] });
  }, [store, from]);
  useLoadOnFocus(load);
  useReloadOnPersonalChange(load);

  const items = payments.map((payment): PaymentToReview => {
    const key = payment.ids[0];
    const day = toDateString(payment.paidAt);
    const merchant = known?.merchants.find(
      ({ name }) => merchantKey(name) === merchantKey(payment.merchant),
    );
    const usualCategoryId = merchant?.category.id ?? null;
    return {
      ...payment,
      key,
      day,
      merchant: merchant?.name ?? payment.merchant,
      isKnownMerchant: !!merchant,
      usualCategoryId,
      categoryId: chosen[key] ?? usualCategoryId,
      maybeAdded: known?.expenses.find(
        ({ amount, expense_date }) => amount === Number(payment.amount) && expense_date === day,
      ),
    };
  });

  // Those that can be added together: nothing left to choose, and not possibly added already.
  const seen = new Set<string>();
  const ready = items.filter(({ amount, day, categoryId, maybeAdded }) => {
    const isFirst = !seen.has(`${amount} ${day}`);
    seen.add(`${amount} ${day}`);
    return isFirst && categoryId && !maybeAdded;
  });

  /** Saves payments as personal expenses. Gives an error if one couldn't be saved. */
  async function add(toAdd: PaymentToReview[]) {
    const saved: PaymentToReview[] = [];
    const added: AddedExpense[] = [];
    let error: string | null = null;
    for (const payment of toAdd) {
      if (!payment.categoryId) continue;
      const amount = Number(payment.amount);
      const result = await store.addExpense({
        amount,
        category_id: payment.categoryId,
        title: null,
        merchant: payment.merchant || null,
        expense_date: payment.day,
      });
      if (result.error) {
        error = result.error.message;
        break;
      }
      saved.push(payment);
      added.push({ id: result.data, amount, groupId: null });
    }
    if (saved.length > 0) {
      recordAction({ payments: saved, added });
      skipReminderToday();
    }
    return error;
  }

  const skip = (toSkip: FoundPayment[]) => recordAction({ payments: toSkip, added: [] });

  /** Deletes what the last action added and brings its payments back. Gives an error if it can't. */
  async function undo() {
    for (const { id, groupId } of actions.at(-1)?.added ?? []) {
      const { error } = groupId
        ? await supabase.from('group_expenses').delete().eq('id', id)
        : await store.deleteExpense(id);
      if (error) return error.message;
    }
    takeBackAction();
    return null;
  }

  return {
    /** `null` until what is known about them has loaded. */
    items: known ? items : null,
    ready,
    categories,
    categoriesError,
    reloadCategories,
    choose: (key: string, categoryId: string) =>
      setChosen((chosen) => ({ ...chosen, [key]: categoryId })),
    add,
    skip,
    undo,
  };
}
