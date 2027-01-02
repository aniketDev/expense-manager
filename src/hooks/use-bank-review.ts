import { useCallback, useState } from 'react';

import { PERSONAL } from '@/components/add-to-row';
import type { Expense } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBankMessages, type AddedExpense } from '@/hooks/use-bank-messages';
import { useCategories } from '@/hooks/use-categories';
import { useGroupForReview } from '@/hooks/use-group-for-review';
import { useGroups, type GroupSummary } from '@/hooks/use-groups';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import type { FoundPayment } from '@/utils/bank-message';
import { toDateString } from '@/utils/date';
import { merchantKey, type KnownMerchant } from '@/utils/merchant';
import { skipReminderToday } from '@/utils/reminder';
import { equalShares } from '@/utils/split';
import { supabase } from '@/utils/supabase';

/** More expenses than anyone adds in the days that are looked at. */
const MOST_EXPENSES = 5000;

/** A payment with what is known about it from earlier expenses. */
export type PaymentToReview = FoundPayment & {
  key: string;
  /** `YYYY-MM-DD` */
  day: string;
  /** The group it goes to, or `null` for a personal expense. */
  group: GroupSummary | null;
  /** Written the way it was before in that place, if this merchant was used before. */
  merchant: string;
  isKnownMerchant: boolean;
  /** The category this merchant had last time. */
  usualCategoryId: string | null;
  /** The chosen category, else the usual one. A group's own category if it goes to a group. */
  categoryId: string | null;
  /** An expense of the same amount on the same day, which may be this payment. */
  maybeAdded: Expense | undefined;
};

const choiceKey = (key: string, place: string) => `${key} ${place}`;

/** Payments waiting for a review, and what can be done with them. */
export function useBankReview() {
  const store = usePersonalStore();
  const { payments, recordAction, takeBackAction, actions } = useBankMessages();
  const { session } = useAuthContext();
  const personal = useCategories(true);
  const { groups } = useGroups();
  const [known, setKnown] = useState<{ merchants: KnownMerchant[]; expenses: Expense[] }>();
  // By payment: the group, and by payment and place the category, as each place has its own.
  const [chosenPlaces, setChosenPlaces] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<Record<string, string>>({});

  // Only what is on screen can be given a group, so one group is loaded at a time.
  const currentPlace = payments[0] && chosenPlaces[payments[0].ids[0]];
  const currentGroupId = groups?.find(({ id }) => id === currentPlace)?.id ?? null;
  const inGroups = useGroupForReview(currentGroupId);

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
    const isSameMerchant = ({ name }: KnownMerchant) =>
      merchantKey(name) === merchantKey(payment.merchant);
    const isSamePayment = ({ amount, expense_date }: Expense) =>
      amount === Number(payment.amount) && expense_date === day;

    const personalMerchant = known?.merchants.find(isSameMerchant);
    const personalCategoryId =
      chosen[choiceKey(key, PERSONAL)] ?? personalMerchant?.category.id ?? null;
    const maybeAdded = known?.expenses.find(isSamePayment);

    const group = groups?.find(({ id }) => id === chosenPlaces[key]) ?? null;
    if (group) {
      const inGroup = inGroups.loaded[group.id];
      const merchant = inGroup?.merchants.find(isSameMerchant);
      // The same category in the group, if it has one with that name.
      const name = personal.categories
        ?.find(({ id }) => id === personalCategoryId)
        ?.name.toLowerCase();
      const sameName = inGroup?.categories.find((category) => category.name.toLowerCase() === name);
      return {
        ...payment,
        key,
        day,
        group,
        merchant: merchant?.name ?? personalMerchant?.name ?? payment.merchant,
        isKnownMerchant: !!merchant,
        usualCategoryId: merchant?.category.id ?? null,
        categoryId:
          chosen[choiceKey(key, group.id)] ?? merchant?.category.id ?? sameName?.id ?? null,
        // Someone else in the group may have added it.
        maybeAdded: inGroup?.expenses.find(isSamePayment) ?? maybeAdded,
      };
    }
    return {
      ...payment,
      key,
      day,
      group,
      merchant: personalMerchant?.name ?? payment.merchant,
      isKnownMerchant: !!personalMerchant,
      usualCategoryId: personalMerchant?.category.id ?? null,
      categoryId: personalCategoryId,
      maybeAdded,
    };
  });

  // Those that can be added together: nothing left to choose, and not possibly added already.
  const seen = new Set<string>();
  const ready = items.filter(({ amount, day, categoryId, maybeAdded }) => {
    const isFirst = !seen.has(`${amount} ${day}`);
    seen.add(`${amount} ${day}`);
    return isFirst && categoryId && !maybeAdded;
  });

  /** Saves a payment in its group: paid by the user, and split equally between everyone. */
  async function addToGroup(payment: PaymentToReview, group: GroupSummary, categoryId: string) {
    const me = group.members.find(({ user_id }) => user_id === session?.user.id);
    if (!me) return { data: null, error: { message: `You are no longer in ${group.name}.` } };
    const amount = Number(payment.amount);
    return supabase.rpc('save_group_expense', {
      // The generated type says string, but the function creates an expense when given null.
      p_id: null as unknown as string,
      p_group_id: group.id,
      p_title: '',
      p_merchant: payment.merchant,
      p_category_id: categoryId,
      p_amount: amount,
      p_paid_by: me.id,
      p_split_type: 'equal',
      p_expense_date: payment.day,
      p_shares: equalShares(
        amount,
        group.members.map(({ id }) => id),
      ),
    });
  }

  /** Saves payments as expenses, each in its place. Gives an error if one couldn't be saved. */
  async function add(toAdd: PaymentToReview[]) {
    const saved: PaymentToReview[] = [];
    const added: AddedExpense[] = [];
    let error: string | null = null;
    for (const payment of toAdd) {
      if (!payment.categoryId) continue;
      const amount = Number(payment.amount);
      const result = payment.group
        ? await addToGroup(payment, payment.group, payment.categoryId)
        : await store.addExpense({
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
      added.push({ id: result.data, amount, groupId: payment.group?.id ?? null });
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
    /** The user's groups; empty for guests, and until they load. */
    groups: groups ?? [],
    /** Those of the place the first payment goes to; `null` until they load. */
    categories: currentGroupId
      ? (inGroups.loaded[currentGroupId]?.categories ?? null)
      : personal.categories,
    categoriesError: currentGroupId ? inGroups.error : personal.error,
    reloadCategories: currentGroupId ? inGroups.reload : personal.reload,
    choosePlace: (key: string, place: string) =>
      setChosenPlaces((places) => ({ ...places, [key]: place })),
    chooseCategory: ({ key, group }: PaymentToReview, categoryId: string) =>
      setChosen((chosen) => ({ ...chosen, [choiceKey(key, group?.id ?? PERSONAL)]: categoryId })),
    add,
    skip,
    undo,
  };
}
