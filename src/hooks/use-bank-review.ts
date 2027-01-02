import { useCallback, useState } from 'react';

import { PERSONAL } from '@/components/add-to-row';
import type { Expense, ExpenseFields, PlannedPayment } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBankMessages, type AddedExpense } from '@/hooks/use-bank-messages';
import { useCategories } from '@/hooks/use-categories';
import { useGroupForReview } from '@/hooks/use-group-for-review';
import { useGroups, type GroupSummary } from '@/hooks/use-groups';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { usePlannedPayments } from '@/hooks/use-planned-payments';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import type { FoundPayment } from '@/utils/bank-message';
import { toDateString } from '@/utils/date';
import { findAdded, matchBills, type BillMatch } from '@/utils/match-bills';
import { merchantKey, type KnownMerchant } from '@/utils/merchant';
import { skipReminderToday } from '@/utils/reminder';
import { equalShares } from '@/utils/split';
import { supabase } from '@/utils/supabase';

/** More expenses than anyone adds in the days that are looked at. */
const MOST_EXPENSES = 5000;
/** As far back as `findAdded` looks for an expense that was added before the message. */
const DAYS_BEFORE = 3;
const DAY_MS = 86_400_000;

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
  /** The upcoming payment it may pay, and whether adding it marks that as paid. */
  bill: (BillMatch<PlannedPayment> & { isChosen: boolean }) | undefined;
  /** An expense that may be this payment. */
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
  // By payment: whether it pays the bill that was suggested, once the person has said.
  const [chosenBills, setChosenBills] = useState<Record<string, boolean>>({});
  const { payments: bills } = usePlannedPayments();
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const matches = matchBills(
    payments.map((payment) => ({
      key: payment.ids[0],
      merchant: payment.merchant,
      amount: Number(payment.amount),
      day: toDateString(payment.paidAt),
    })),
    bills ?? [],
  );
  /** The bill a payment pays, if that is sure or the person said so. */
  function billOf(key: string) {
    const match = matches.get(key);
    return match && (chosenBills[key] ?? match.isSure) ? match.bill : undefined;
  }
  /** Where a payment goes: what was chosen, else its bill's place. */
  function placeOf(key: string) {
    return chosenPlaces[key] ?? billOf(key)?.group_id ?? PERSONAL;
  }

  // Only what is on screen can be given a group, so one group is loaded at a time.
  const currentPlace = payments[0] && placeOf(payments[0].ids[0]);
  const currentGroupId = groups?.find(({ id }) => id === currentPlace)?.id ?? null;
  const inGroups = useGroupForReview(currentGroupId);

  // The first day among the payments; the day in a message can be before it arrived.
  const firstDay = payments.map(({ paidAt }) => paidAt.getTime()).sort((a, b) => a - b)[0] as
    number | undefined;
  // And some days before, as an expense can be added before the bank's message.
  const from =
    firstDay === undefined ? undefined : toDateString(new Date(firstDay - DAYS_BEFORE * DAY_MS));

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

  const addedNow = new Set(actions.flatMap(({ added }) => added.map(({ id }) => id)));
  const items = payments.map((payment): PaymentToReview => {
    const key = payment.ids[0];
    const day = toDateString(payment.paidAt);
    const isSameMerchant = ({ name }: KnownMerchant) =>
      merchantKey(name) === merchantKey(payment.merchant);
    const match = matches.get(key);
    const paidBill = billOf(key);
    const bill = match && { ...match, isChosen: !!paidBill };
    // Other payments of this review aren't the same one.
    const findSame = (expenses: Expense[] = []) =>
      findAdded(
        { merchant: payment.merchant, amount: Number(payment.amount), day },
        expenses.filter(({ id }) => !addedNow.has(id)),
      );

    const personalMerchant = known?.merchants.find(isSameMerchant);
    const personalCategoryId =
      chosen[choiceKey(key, PERSONAL)] ??
      paidBill?.category?.id ??
      personalMerchant?.category.id ??
      null;
    const maybeAdded = findSame(known?.expenses);

    const group = groups?.find(({ id }) => id === placeOf(key)) ?? null;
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
          chosen[choiceKey(key, group.id)] ??
          (paidBill?.group_id === group.id ? paidBill.group_category_id : null) ??
          merchant?.category.id ??
          sameName?.id ??
          null,
        // Someone else in the group may have added it.
        maybeAdded: findSame(inGroup?.expenses) ?? maybeAdded,
        bill,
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
      bill,
    };
  });

  // Those that can be added together: nothing left to choose or answer, and not possibly added
  // already. A group has to be loaded to know that.
  const seen = new Set<string>();
  const ready = items.filter(({ key, amount, day, group, categoryId, maybeAdded, bill }) => {
    const isFirst = !seen.has(`${amount} ${day}`);
    seen.add(`${amount} ${day}`);
    const isAnswered = !bill || bill.isSure || chosenBills[key] !== undefined;
    const isGroupReady = !group || !!inGroups.loaded[group.id];
    return isFirst && categoryId && !maybeAdded && isAnswered && isGroupReady;
  });

  /** Saves a payment in its group: paid by the user, and split equally between everyone. */
  async function addToGroup(payment: PaymentToReview, group: GroupSummary, categoryId: string) {
    const me = group.members.find(({ user_id }) => user_id === session?.user.id);
    if (!me) return { data: null, error: { message: `You are no longer in ${group.name}.` } };
    const amount = Number(payment.amount);
    const bill = payment.bill?.isChosen ? payment.bill.bill : null;
    return supabase.rpc('save_group_expense', {
      // The generated type says string, but the function creates an expense when given null.
      p_id: null as unknown as string,
      p_group_id: group.id,
      p_title: bill?.title ?? '',
      p_merchant: bill?.merchant ?? payment.merchant,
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
      const bill = payment.bill?.isChosen ? payment.bill.bill : undefined;
      // In one step with marking its bill as paid, if there is one.
      const addToPersonal = (fields: ExpenseFields) =>
        bill ? store.payPlannedPayment(bill.id, bill.next_date, fields) : store.addExpense(fields);
      const result = payment.group
        ? await addToGroup(payment, payment.group, payment.categoryId)
        : await addToPersonal({
            amount,
            category_id: payment.categoryId,
            // A bill is named the way the person did.
            title: bill?.title ?? null,
            merchant: bill?.merchant ?? (payment.merchant || null),
            expense_date: payment.day,
          });
      if (result.error) {
        error = result.error.message;
        break;
      }
      saved.push(payment);
      added.push({ id: result.data, amount, groupId: payment.group?.id ?? null, bill });
      if (payment.group && bill) {
        const { error: billError } = await store.finishDueDate(bill.id, bill.next_date);
        if (billError) {
          error = `The expense was added, but its bill is still listed in Upcoming. Skip it there. ${billError.message}`;
          break;
        }
      }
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
    for (const { id, groupId, bill } of actions.at(-1)?.added ?? []) {
      const { error } = groupId
        ? await supabase.from('group_expenses').delete().eq('id', id)
        : await store.deleteExpense(id);
      if (error) return error.message;
      if (bill) {
        const restored = await store.restoreDueDate(bill);
        if (restored.error) return restored.error.message;
      }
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
    /** Says whether a payment pays the bill that was suggested. */
    chooseBill: (key: string, isChosen: boolean) =>
      setChosenBills((bills) => ({ ...bills, [key]: isChosen })),
    chooseCategory: ({ key, group }: PaymentToReview, categoryId: string) =>
      setChosen((chosen) => ({ ...chosen, [choiceKey(key, group?.id ?? PERSONAL)]: categoryId })),
    add,
    skip,
    undo,
  };
}
