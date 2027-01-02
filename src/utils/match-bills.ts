/*
 * Which upcoming payment a bank payment pays. Everything happens on the phone. This file imports
 * nothing, so that it can't save, log or send a message, and Node's test runner can load it.
 */

/** How many days before or after its due date a bill may be paid. */
const DAYS = 7;
/** Less for weekly ones, so that they don't match the week before or after. */
const DAYS_WEEKLY = 3;
/** How many days apart an expense and a message about it can be, at the same merchant. */
const DAYS_ADDED = 3;

type Payment = { key: string; merchant: string; amount: number; /** `YYYY-MM-DD` */ day: string };

type Bill = {
  amount: number;
  title: string | null;
  merchant: string | null;
  repeat: string;
  next_date: string;
};

export type BillMatch<T> = {
  bill: T;
  /** The merchant and amount are both the same. Otherwise the person has to say. */
  isSure: boolean;
};

const nameKey = (name: string | null) => (name ?? '').trim().toLowerCase();

const daysBetween = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;

/** The bill each payment may pay, by the payment's key. Each bill is given to one payment. */
export function matchBills<T extends Bill>(payments: Payment[], bills: T[]) {
  const pairs = payments.flatMap((payment) =>
    bills.flatMap((bill) => {
      const days = daysBetween(payment.day, bill.next_date);
      if (days > (bill.repeat === 'weekly' ? DAYS_WEEKLY : DAYS)) return [];
      const name = nameKey(payment.merchant);
      const isSameName =
        name !== '' && [bill.merchant, bill.title].some((other) => nameKey(other) === name);
      const isSameAmount = payment.amount === bill.amount;
      if (!isSameName && !isSameAmount) return [];
      const isSure = isSameName && isSameAmount;
      return [{ key: payment.key, bill, isSure, days, rank: isSure ? 0 : isSameName ? 1 : 2 }];
    }),
  );
  pairs.sort((a, b) => a.rank - b.rank || a.days - b.days);

  const matches = new Map<string, BillMatch<T>>();
  const taken = new Set<T>();
  for (const { key, bill, isSure } of pairs) {
    if (matches.has(key) || taken.has(bill)) continue;
    matches.set(key, { bill, isSure });
    taken.add(bill);
  }
  return matches;
}

/**
 * An expense that may be this payment: the same amount on the same day, or a few days apart at the
 * same merchant, as banks can be later than the person was.
 */
export function findAdded<
  T extends { amount: number; merchant: string | null; expense_date: string },
>({ merchant, amount, day }: Omit<Payment, 'key'>, expenses: T[]): T | undefined {
  const same = expenses.filter((expense) => expense.amount === amount);
  return (
    same.find(({ expense_date }) => expense_date === day) ??
    same.find(
      (expense) =>
        nameKey(merchant) !== '' &&
        nameKey(expense.merchant) === nameKey(merchant) &&
        daysBetween(expense.expense_date, day) <= DAYS_ADDED,
    )
  );
}
