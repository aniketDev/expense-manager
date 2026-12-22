-- ============================================
-- BUDGETS TABLE
-- ============================================

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,  -- null = overall budget
  amount numeric(12,2) not null check (amount > 0),
  period text not null default 'monthly' check (period in ('monthly', 'weekly')),
  year int not null,
  month int not null check (month between 1 and 12),
  created_at timestamptz default now() not null
);

-- Indexes
create index budgets_user_id_idx on public.budgets (user_id);
create index budgets_category_id_idx on public.budgets (category_id);
-- Composite index for common query pattern: get budgets for a specific month
create index budgets_user_year_month_idx on public.budgets (user_id, year, month);

-- Unique constraint: one budget per user per category per period
alter table public.budgets
  add constraint budgets_user_category_period_unique
  unique (user_id, category_id, period, year, month);

-- Enable RLS
alter table public.budgets enable row level security;

-- RLS Policies
create policy "Users can view their own budgets"
  on public.budgets for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own budgets"
  on public.budgets for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own budgets"
  on public.budgets for update
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can delete their own budgets"
  on public.budgets for delete
  to authenticated
  using ((select auth.uid()) = user_id);
