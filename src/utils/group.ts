import { z } from 'zod';

import { amountSchema, parseAmount } from '@/utils/amount';

export const BUDGET_PERIODS = [
  { value: 'monthly', label: 'Monthly', hint: 'Starts again each month, like a shared home' },
  { value: 'total', label: 'One total', hint: 'One amount for the whole group, like a trip' },
] as const;

export type BudgetPeriod = (typeof BUDGET_PERIODS)[number]['value'];

export const memberSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(50, 'Keep it under 50 characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, 'This email is too long')
    .refine((value) => value === '' || z.email().safeParse(value).success, 'Enter a valid email'),
});

export const groupSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(50, 'Keep it under 50 characters'),
  period: z.enum(['monthly', 'total']),
  budget: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || amountSchema.safeParse(value).success,
      'Enter an amount, such as 5000, or leave it empty',
    ),
  members: z.array(memberSchema).superRefine((members, context) => {
    const seen = new Set<string>();
    members.forEach(({ email }, index) => {
      if (!email) return;
      if (seen.has(email)) {
        context.addIssue({
          code: 'custom',
          path: [index, 'email'],
          message: 'Someone above has this email',
        });
      }
      seen.add(email);
    });
  }),
});

export type GroupFields = z.infer<typeof groupSchema>;

/** The budget column's value for what the user typed: empty means no budget. */
export const toBudgetAmount = (budget: string) => (budget ? parseAmount(budget) : null);

export const budgetLabel = (period: string) =>
  period === 'total' ? 'Total budget' : 'Monthly budget';

/** Up to two letters for an avatar: "Ravi Kumar" is RK, "meera" is M. */
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

/** The signed-in user first, then everyone else by name. */
export function sortMembers<T extends { display_name: string; user_id: string | null }>(
  members: T[],
  userId: string,
) {
  return [...members].sort(
    (a, b) =>
      Number(b.user_id === userId) - Number(a.user_id === userId) ||
      a.display_name.localeCompare(b.display_name),
  );
}

export const formatMemberCount = (count: number) =>
  `${count} ${count === 1 ? 'member' : 'members'}`;
