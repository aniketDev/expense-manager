/**
 * Splitting and balance maths for group expenses. Everything works in paise (whole numbers),
 * so shares always add up to the expense exactly.
 */

export const SPLIT_TYPES = [
  { value: 'equal', label: 'Equally' },
  { value: 'exact', label: 'Exact amounts' },
  { value: 'percent', label: 'Percentages' },
] as const;

export type SplitType = (typeof SPLIT_TYPES)[number]['value'];

export const toPaise = (rupees: number) => Math.round(rupees * 100);
export const fromPaise = (paise: number) => paise / 100;

/** Splits as evenly as possible. When paise are left over, the first people pay one more. */
export function splitEqually(totalPaise: number, count: number) {
  const base = Math.floor(totalPaise / count);
  const extra = totalPaise - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < extra ? 1 : 0));
}

/** What each member pays of an amount in rupees split equally, as an expense's shares are saved. */
export function equalShares(amount: number, memberIds: string[]) {
  const parts = splitEqually(toPaise(amount), memberIds.length);
  return memberIds.map((member_id, i) => ({
    member_id,
    amount: fromPaise(parts[i]),
    percent: null,
  }));
}

/**
 * Fills in the parts people haven't typed, sharing what is left of `total` equally between them.
 * Works in hundredths, so for both paise and percentages.
 */
export function fillParts(total: number, typed: number[], count: number) {
  const left = total - typed.reduce((sum, part) => sum + part, 0);
  return count > 0 ? splitEqually(Math.max(left, 0), count) : [];
}

/**
 * Splits by percentages that add up to 100, with up to two decimals each. Paise left over
 * from rounding down go to the largest remainders, so the shares add up to the total.
 */
export function splitByPercent(totalPaise: number, percents: number[]) {
  // Hundredths of a percent keep the maths in whole numbers.
  const parts = percents.map((percent) => totalPaise * Math.round(percent * 100));
  const shares = parts.map((part) => Math.floor(part / 10000));
  let left = totalPaise - shares.reduce((sum, share) => sum + share, 0);
  const byRemainder = parts
    .map((part, index) => ({ index, remainder: part % 10000 }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (left <= 0) break;
    shares[index] += 1;
    left -= 1;
  }
  return shares;
}

type ExpenseForBalance = {
  paid_by: string;
  amount: number;
  shares: { member_id: string; amount: number }[];
};
type SettlementForBalance = { from_member: string; to_member: string; amount: number };

/**
 * Each member's balance in paise: positive if the group owes them, negative if they owe the
 * group. Paying for an expense adds to it, each share takes away, and paying someone back
 * moves money from the receiver's balance to the payer's.
 */
export function computeBalances(
  expenses: ExpenseForBalance[],
  settlements: SettlementForBalance[],
) {
  const balances = new Map<string, number>();
  const add = (memberId: string, paise: number) =>
    balances.set(memberId, (balances.get(memberId) ?? 0) + paise);

  for (const { paid_by, amount, shares } of expenses) {
    add(paid_by, toPaise(amount));
    for (const share of shares) add(share.member_id, -toPaise(share.amount));
  }
  for (const { from_member, to_member, amount } of settlements) {
    add(from_member, toPaise(amount));
    add(to_member, -toPaise(amount));
  }
  return balances;
}

export type Debt = { from: string; to: string; paise: number };

/**
 * The fewest payments that settle everyone up, found by repeatedly matching whoever owes the
 * most with whoever is owed the most.
 */
export function simplifyDebts(balances: Map<string, number>): Debt[] {
  const byAmount = (a: { paise: number }, b: { paise: number }) => b.paise - a.paise;
  const owed = [...balances]
    .filter(([, paise]) => paise > 0)
    .map(([id, paise]) => ({ id, paise }))
    .sort(byAmount);
  const owing = [...balances]
    .filter(([, paise]) => paise < 0)
    .map(([id, paise]) => ({ id, paise: -paise }))
    .sort(byAmount);

  const debts: Debt[] = [];
  let i = 0;
  let j = 0;
  while (i < owing.length && j < owed.length) {
    const paise = Math.min(owing[i].paise, owed[j].paise);
    debts.push({ from: owing[i].id, to: owed[j].id, paise });
    owing[i].paise -= paise;
    owed[j].paise -= paise;
    if (owing[i].paise === 0) i += 1;
    if (owed[j].paise === 0) j += 1;
  }
  return debts;
}
