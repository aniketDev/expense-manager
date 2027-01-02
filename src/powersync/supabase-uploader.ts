import { UpdateType, type CrudEntry, type UploadMutationsOptions } from '@powersync/react-native';

import { reportRejectedUpload } from '@/powersync/upload-rejections';
import { supabase } from '@/utils/supabase';

type Table = 'expenses' | 'categories' | 'budgets' | 'planned_payments';
type PostgrestError = { code?: string; message: string };

// SQLite keeps booleans as 0 or 1; Postgres wants true or false.
const BOOLEAN_COLUMNS: Record<Table, string[]> = {
  expenses: ['is_split'],
  categories: ['is_default'],
  budgets: [],
  planned_payments: [],
};

/*
 * Supabase errors that retrying can never fix: invalid data (class 22), a broken rule such as a
 * duplicate name or a missing category (class 23), or a row the user may not touch (42501).
 * Anything else, such as no connection, is thrown so PowerSync retries later.
 */
const PERMANENT = [/^22...$/, /^23...$/, /^42501$/];

/**
 * Sends the changes queued on the phone to Supabase, one write transaction at a time, as the
 * signed-in user (so the database's access rules apply).
 */
export async function uploadToSupabase({ database, abort }: UploadMutationsOptions): Promise<void> {
  for (;;) {
    const transaction = await database.getNextCrudTransaction();
    if (!transaction) return;

    for (const entry of transaction.crud) {
      const error = await apply(entry, abort);
      if (!error) continue;
      if (!PERMANENT.some((pattern) => pattern.test(error.code ?? ''))) throw error;
      reportRejectedUpload({
        table: entry.table,
        op: entry.op,
        code: error.code!,
        message: error.message,
      });
    }
    // Without this, the same transaction comes back forever and nothing else uploads.
    await transaction.complete();
  }
}

async function apply(entry: CrudEntry, abort?: AbortSignal): Promise<PostgrestError | null> {
  const table = entry.table as Table;
  const values = toPostgres(table, entry.opData ?? {});
  // Typed as one table: they all share this code, and the database checks the columns.
  const query = supabase.from(table as 'expenses');

  switch (entry.op) {
    case UpdateType.PUT: {
      const { error } = await withAbort(query.upsert({ ...values, id: entry.id } as never), abort);
      if (error?.code === '23505' && table === 'budgets') {
        return replaceBudget(values, abort);
      }
      return error;
    }
    case UpdateType.PATCH: {
      const { error } = await withAbort(query.update(values as never).eq('id', entry.id), abort);
      return error;
    }
    case UpdateType.DELETE: {
      const { error } = await withAbort(query.delete().eq('id', entry.id), abort);
      return error;
    }
  }
}

/**
 * Another device already set this budget (same category and month) while this one was offline.
 * Keep the newer amount on the existing budget rather than losing it. The phone's extra copy goes
 * away at the next sync, and the existing budget arrives with the new amount.
 */
async function replaceBudget(
  values: Record<string, unknown>,
  abort?: AbortSignal,
): Promise<PostgrestError | null> {
  let query = supabase
    .from('budgets')
    .update({ amount: values.amount as number })
    .eq('user_id', values.user_id as string)
    .eq('period', values.period as string)
    .eq('year', values.year as number);
  query =
    values.category_id == null
      ? query.is('category_id', null)
      : query.eq('category_id', values.category_id as string);
  query =
    values.month == null ? query.is('month', null) : query.eq('month', values.month as number);
  const { error } = await withAbort(query, abort);
  return error;
}

function toPostgres(table: Table, data: Record<string, unknown>): Record<string, unknown> {
  const values = { ...data };
  for (const column of BOOLEAN_COLUMNS[table]) {
    if (column in values && values[column] != null) values[column] = Boolean(values[column]);
  }
  return values;
}

function withAbort<T extends { abortSignal(signal: AbortSignal): T }>(
  query: T,
  abort?: AbortSignal,
): T {
  return abort ? query.abortSignal(abort) : query;
}
