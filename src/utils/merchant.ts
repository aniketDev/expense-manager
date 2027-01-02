import type { Category } from '@/data/personal/types';

export const MERCHANT_MAX_LENGTH = 60;

/** A merchant used before, with the category of its latest expense. */
export type KnownMerchant = { name: string; category: Pick<Category, 'id' | 'name' | 'icon'> };

/** What a merchant is compared by: "Swiggy" and "swiggy " are the same one. */
export const merchantKey = (name: string | null) => (name ?? '').trim().toLowerCase();

/** The merchants in these expenses, each once. Give them newest first, to get the latest use. */
export function toKnownMerchants(
  expenses: { merchant: string | null; category: KnownMerchant['category'] }[],
) {
  const byKey = new Map<string, KnownMerchant>();
  for (const { merchant, category } of expenses) {
    const key = merchantKey(merchant);
    if (key && !byKey.has(key)) byKey.set(key, { name: merchant!.trim(), category });
  }
  return [...byKey.values()];
}

/** Merchants that match what is being typed, those starting with it first. */
export function suggestMerchants(merchants: KnownMerchant[], typed: string, count: number) {
  const key = merchantKey(typed);
  const matches = merchants
    .map((merchant) => ({ merchant, at: merchantKey(merchant.name).indexOf(key) }))
    // One typed in full has nothing left to suggest.
    .filter(({ merchant, at }) => at >= 0 && merchantKey(merchant.name) !== key);
  return [...matches.filter(({ at }) => at === 0), ...matches.filter(({ at }) => at > 0)]
    .slice(0, count)
    .map(({ merchant }) => merchant);
}

/**
 * How lists name an expense: by its merchant, else its note, else its category. `note` is set when
 * there is one besides the name.
 */
export function describeExpense(
  expense: { merchant: string | null; title: string | null; category: { name: string } },
  showMerchant = true,
) {
  const merchant = showMerchant ? expense.merchant : null;
  return {
    name: merchant || expense.title || expense.category.name,
    note: merchant ? expense.title : null,
  };
}

/**
 * The first `count` different expenses. Those with the same merchant or note and the same category
 * count as one; those with neither are left out. Give them latest first.
 */
export function differentExpenses<
  T extends {
    merchant: string | null;
    title: string | null;
    category: { id: string; name: string };
  },
>(expenses: T[], count: number): T[] {
  const latest = new Map<string, T>();
  for (const expense of expenses) {
    if (!merchantKey(expense.merchant) && !merchantKey(expense.title)) continue;
    const key = `${expense.category.id}:${merchantKey(describeExpense(expense).name)}`;
    if (!latest.has(key)) latest.set(key, expense);
  }
  return [...latest.values()].slice(0, count);
}
