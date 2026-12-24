import type { PostgrestError } from '@supabase/supabase-js';

import { BUDGET_CONFLICT_COLUMNS, toBudgetPeriod } from '@/utils/budget';
import { addMonths } from '@/utils/date';
import { buildTextFilter } from '@/utils/search';
import { supabase } from '@/utils/supabase';

import type { Category, PersonalStore, SpendingEntry, StoreError } from './types';

/** What `ExpenseRow` needs. */
const EXPENSE_COLUMNS =
  'id, amount, title, expense_date, category:categories(id, name, icon, color)';
const CATEGORY_COLUMNS = 'id, name, icon, color';

const toError = (error: PostgrestError): StoreError => ({
  message: error.message,
  code: error.code,
});

/** Converts a Supabase response into a store result. */
function result<T>({ data, error }: { data: T | null; error: PostgrestError | null }) {
  return error ? { data: null, error: toError(error) } : { data: data as T, error: null };
}

const done = ({ error }: { error: PostgrestError | null }) => ({
  error: error ? toError(error) : null,
});

/** The signed-in user's data in Supabase. Row-level security limits every query to their rows. */
export function createCloudStore(userId: string): PersonalStore {
  return {
    key: `cloud:${userId}`,

    async listCategories() {
      return result(
        await supabase
          .from('categories')
          .select(CATEGORY_COLUMNS)
          .eq('user_id', userId)
          .order('sort_order')
          // New accounts start with every category at 0, so ties fall back to the name.
          .order('name'),
      );
    },

    async getCategory(id) {
      return result(
        await supabase.from('categories').select(CATEGORY_COLUMNS).eq('id', id).maybeSingle(),
      );
    },

    async addCategory(fields) {
      // At the end of the list. Orders are numbered from 0 once the user reorders.
      const { count } = await supabase
        .from('categories')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
      return done(
        await supabase
          .from('categories')
          .insert({ ...fields, user_id: userId, sort_order: count ?? 999 }),
      );
    },

    async updateCategory(id, fields) {
      // `single()` reports an error if the category was deleted in the meantime.
      return done(
        await supabase.from('categories').update(fields).eq('id', id).select('id').single(),
      );
    },

    async saveCategoryOrder(categories: Category[]) {
      return done(
        await supabase.from('categories').upsert(
          categories.map(({ id, name, icon, color }, index) => ({
            id,
            user_id: userId,
            name,
            icon,
            color,
            sort_order: index,
          })),
          { onConflict: 'id' },
        ),
      );
    },

    async countExpenses(categoryId) {
      const { count, error } = await supabase
        .from('expenses')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', categoryId);
      return result({ data: count ?? 0, error });
    },

    async moveExpenses(fromCategoryId, toCategoryId) {
      return done(
        await supabase
          .from('expenses')
          .update({ category_id: toCategoryId })
          .eq('category_id', fromCategoryId),
      );
    },

    async deleteCategory(id) {
      return done(await supabase.from('categories').delete().eq('id', id));
    },

    async monthExpenses(month) {
      return result(
        await supabase
          .from('expenses')
          .select(EXPENSE_COLUMNS)
          .eq('user_id', userId)
          .gte('expense_date', month)
          .lt('expense_date', addMonths(month, 1))
          .order('expense_date', { ascending: false })
          .order('created_at', { ascending: false }),
      );
    },

    async searchExpenses(filters, start, size) {
      let query = supabase
        .from('expenses')
        .select(EXPENSE_COLUMNS, { count: 'exact' })
        .eq('user_id', userId);
      if (filters.text) query = query.or(buildTextFilter(filters.text, filters.textCategoryIds));
      if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
      if (filters.from) query = query.gte('expense_date', filters.from);
      if (filters.to) query = query.lte('expense_date', filters.to);

      const { data, count, error } = await query
        .order('expense_date', { ascending: false })
        .order('created_at', { ascending: false })
        // Keeps pages consistent when several expenses were created at the same moment.
        .order('id')
        .range(start, start + size - 1);
      return error ? { data: null, error: toError(error) } : { data, count: count ?? 0, error };
    },

    async spending(from, to) {
      // The API returns at most 1,000 rows a request, so load a page at a time.
      const entries: SpendingEntry[] = [];
      for (;;) {
        const { data, count, error } = await supabase
          .from('expenses')
          .select('amount, expense_date, category:categories(id, name, icon, color)', {
            count: 'exact',
          })
          .eq('user_id', userId)
          .gte('expense_date', from)
          .lt('expense_date', to)
          .order('expense_date')
          .order('id')
          .range(entries.length, entries.length + 999);
        if (error) return { data: null, error: toError(error) };
        entries.push(...data);
        if (data.length === 0 || entries.length >= (count ?? 0)) {
          return { data: entries, error: null };
        }
      }
    },

    async getExpense(id) {
      return result(
        await supabase
          .from('expenses')
          .select('amount, category_id, title, expense_date')
          .eq('id', id)
          .maybeSingle(),
      );
    },

    async addExpense(fields) {
      return done(await supabase.from('expenses').insert({ ...fields, user_id: userId }));
    },

    async updateExpense(id, fields) {
      return done(
        await supabase.from('expenses').update(fields).eq('id', id).select('id').single(),
      );
    },

    async deleteExpense(id) {
      return done(await supabase.from('expenses').delete().eq('id', id));
    },

    async monthBudgets(month) {
      return result(
        await supabase
          .from('budgets')
          .select('id, category_id, amount')
          .eq('user_id', userId)
          .eq('period', 'monthly')
          .match(toBudgetPeriod(month)),
      );
    },

    async setBudget(month, categoryId, amount) {
      return done(
        await supabase.from('budgets').upsert(
          {
            user_id: userId,
            category_id: categoryId,
            amount,
            period: 'monthly',
            ...toBudgetPeriod(month),
          },
          { onConflict: BUDGET_CONFLICT_COLUMNS },
        ),
      );
    },

    async copyBudgets(month, budgets) {
      return done(
        await supabase.from('budgets').upsert(
          budgets.map(({ category_id, amount }) => ({
            user_id: userId,
            category_id,
            amount,
            period: 'monthly',
            ...toBudgetPeriod(month),
          })),
          // Keep any budget already set for this month.
          { onConflict: BUDGET_CONFLICT_COLUMNS, ignoreDuplicates: true },
        ),
      );
    },

    async deleteBudget(id) {
      return done(await supabase.from('budgets').delete().eq('id', id));
    },
  };
}
