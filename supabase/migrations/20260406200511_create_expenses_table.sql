-- ============================================
-- EXPENSES TABLE
-- ============================================

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  description text,
  expense_date date not null default current_date,
  receipt_url text,
  is_split boolean default false not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Indexes
create index expenses_user_id_idx on public.expenses (user_id);
create index expenses_category_id_idx on public.expenses (category_id);
-- Composite index for common query: list expenses by user sorted by date
create index expenses_user_date_idx on public.expenses (user_id, expense_date desc);
-- Index for budget calculations: total spend per category per month
create index expenses_user_category_date_idx on public.expenses (user_id, category_id, expense_date);

-- Auto-update updated_at timestamp
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_expenses_updated_at
  before update on public.expenses
  for each row execute function public.update_updated_at_column();

-- Enable RLS
alter table public.expenses enable row level security;

-- RLS Policies
create policy "Users can view their own expenses"
  on public.expenses for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own expenses"
  on public.expenses for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own expenses"
  on public.expenses for update
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can delete their own expenses"
  on public.expenses for delete
  to authenticated
  using ((select auth.uid()) = user_id);
