-- ============================================
-- EXPENSE SPLITS TABLE
-- ============================================

create table public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  debtor_id uuid not null references public.profiles(id) on delete cascade,
  creditor_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  is_settled boolean default false not null,
  created_at timestamptz default now() not null,
  -- A person cannot owe themselves
  constraint expense_splits_no_self_debt check (debtor_id != creditor_id)
);

-- Indexes
create index expense_splits_expense_id_idx on public.expense_splits (expense_id);
create index expense_splits_debtor_id_idx on public.expense_splits (debtor_id);
create index expense_splits_creditor_id_idx on public.expense_splits (creditor_id);
-- For balance calculations: unsettled splits per debtor/creditor pair
create index expense_splits_unsettled_idx on public.expense_splits (debtor_id, creditor_id)
  where is_settled = false;

-- Enable RLS
alter table public.expense_splits enable row level security;

-- RLS: users can view splits where they are debtor or creditor
create policy "Users can view their splits"
  on public.expense_splits for select
  to authenticated
  using (
    (select auth.uid()) = debtor_id
    or (select auth.uid()) = creditor_id
  );

-- RLS: creditor (payer) can create splits
create policy "Creditors can create splits"
  on public.expense_splits for insert
  to authenticated
  with check ((select auth.uid()) = creditor_id);

-- RLS: creditor can update splits
create policy "Creditors can update splits"
  on public.expense_splits for update
  to authenticated
  using ((select auth.uid()) = creditor_id);

-- RLS: creditor can delete splits
create policy "Creditors can delete splits"
  on public.expense_splits for delete
  to authenticated
  using ((select auth.uid()) = creditor_id);

-- Enable Supabase Realtime on this table for instant split notifications
alter publication supabase_realtime add table public.expense_splits;
