import type { KnownMerchant } from '@/utils/merchant';
import type { Repeat, Schedule } from '@/utils/repeat-dates';

/** A category as the app shows it. */
export type Category = { id: string; name: string; icon: string; color: string };

/** An expense as lists show it, with its category. */
export type Expense = {
  id: string;
  amount: number;
  title: string | null;
  merchant: string | null;
  expense_date: string;
  category: Category;
};

/** What the expense form edits. */
export type ExpenseFields = {
  amount: number;
  category_id: string;
  title: string | null;
  merchant: string | null;
  expense_date: string;
};

/** A monthly budget. One with no `category_id` is the overall budget. */
export type Budget = { id: string; category_id: string | null; amount: number };

/** A payment to come, once or repeating. It isn't spending until it is marked as paid. */
export type PlannedPayment = Schedule & {
  id: string;
  amount: number;
  title: string | null;
  merchant: string | null;
  /** `null` for one in a group, or after its category was deleted. */
  category: Category | null;
  /** Set for a payment to add to a group, with one of that group's categories. */
  group_id: string | null;
  group_category_id: string | null;
};

/** What the form for a planned payment edits. */
export type PlannedFields = {
  amount: number;
  title: string | null;
  merchant: string | null;
  category_id: string | null;
  group_id: string | null;
  group_category_id: string | null;
  repeat: Repeat;
  /** The next date it is due. */
  due_date: string;
  /** What its dates are counted from when it is added, if that isn't `due_date`. */
  start_date?: string;
  end_date: string | null;
};

/** One expense in a spending summary. */
export type SpendingEntry = {
  amount: number;
  expense_date: string;
  merchant: string | null;
  category: Category;
};

export type ExpenseFilters = {
  text: string;
  /** Categories whose name matches `text`, so that they count as matches too. */
  textCategoryIds: string[];
  categoryId: string | null;
  /** `YYYY-MM-DD`, inclusive. */
  from: string | null;
  to: string | null;
};

/** `code` uses Postgres's codes for the cases screens handle, so both stores report alike. */
export type StoreError = { message: string; code: string };
export const UNIQUE_VIOLATION = '23505';
export const FOREIGN_KEY_VIOLATION = '23503';
export const NOT_FOUND = 'PGRST116';

export type Result<T> = { data: T; error: null } | { data: null; error: StoreError };
export type Done = { error: StoreError | null };

/**
 * Personal expenses, categories, budgets and planned payments. Kept on the phone for guests and in Supabase for
 * signed-in users; screens use this and never need to know which.
 */
export type PersonalStore = {
  /** Changes when the store does, so that screens reload. */
  key: string;

  listCategories(): Promise<Result<Category[]>>;
  /** The category of every expense since `from` (`YYYY-MM-DD`). */
  usedCategories(from: string): Promise<Result<string[]>>;
  getCategory(id: string): Promise<Result<Category | null>>;
  /** Added at the end of the list. Fails with `UNIQUE_VIOLATION` if the name is taken. */
  addCategory(fields: Omit<Category, 'id'>): Promise<Done>;
  /** Fails with `UNIQUE_VIOLATION` if the name is taken, or `NOT_FOUND` if it was deleted. */
  updateCategory(id: string, fields: Omit<Category, 'id'>): Promise<Done>;
  saveCategoryOrder(categories: Category[]): Promise<Done>;
  countExpenses(categoryId: string): Promise<Result<number>>;
  /** Moves planned payments too. */
  moveExpenses(fromCategoryId: string, toCategoryId: string): Promise<Done>;
  /** Deletes its budgets too, and planned payments lose their category. Fails with `FOREIGN_KEY_VIOLATION` if it still has expenses. */
  deleteCategory(id: string): Promise<Done>;

  /** Newest first. `month` is `YYYY-MM-01`. */
  monthExpenses(month: string): Promise<Result<Expense[]>>;
  /** Newest first, `size` expenses from `start`, with how many match in all and what they add up to. */
  searchExpenses(
    filters: ExpenseFilters,
    start: number,
    size: number,
  ): Promise<
    | { data: Expense[]; count: number; total: number; error: null }
    | { data: null; error: StoreError }
  >;
  /** Every expense from `from` up to, not including, `to`, oldest first. */
  spending(from: string, to: string): Promise<Result<SpendingEntry[]>>;
  /**
   * The latest expenses with a merchant or note, to add again. Those with the same one and the
   * same category count as one, with the latest amount.
   */
  recentExpenses(count: number): Promise<Result<Expense[]>>;
  /** Every merchant used, latest first. */
  knownMerchants(): Promise<Result<KnownMerchant[]>>;
  getExpense(id: string): Promise<Result<ExpenseFields | null>>;
  /** Gives the new expense's ID. */
  addExpense(fields: ExpenseFields): Promise<Result<string>>;
  /** Fails with `NOT_FOUND` if it was deleted. */
  updateExpense(id: string, fields: ExpenseFields): Promise<Done>;
  deleteExpense(id: string): Promise<Done>;

  monthBudgets(month: string): Promise<Result<Budget[]>>;
  /** Sets or replaces the budget for a category, or the overall one when `categoryId` is null. */
  setBudget(month: string, categoryId: string | null, amount: number): Promise<Done>;
  /** Adds these budgets to `month`, keeping any it already has. */
  copyBudgets(month: string, budgets: Budget[]): Promise<Done>;
  deleteBudget(id: string): Promise<Done>;

  /** Soonest first. */
  plannedPayments(): Promise<Result<PlannedPayment[]>>;
  getPlannedPayment(id: string): Promise<Result<PlannedPayment | null>>;
  addPlannedPayment(fields: PlannedFields): Promise<Done>;
  /** Fails with `NOT_FOUND` if it was deleted. */
  updatePlannedPayment(id: string, fields: PlannedFields): Promise<Done>;
  deletePlannedPayment(id: string): Promise<Done>;
  /**
   * Adds the expense for the payment due on `dueDate` and moves on to the next date, in one step.
   * Fails with `NOT_FOUND` if that date was already paid or skipped. Gives the expense's ID.
   */
  payPlannedPayment(id: string, dueDate: string, fields: ExpenseFields): Promise<Result<string>>;
  /**
   * Moves on from `dueDate` without adding anything, deleting the payment if nothing more is due.
   * Does nothing if that date was already paid or skipped.
   */
  finishDueDate(id: string, dueDate: string): Promise<Done>;
  /** Takes back that a date was paid or skipped, given the payment as it was before. */
  restoreDueDate(payment: PlannedPayment): Promise<Done>;
};
