-- Payments a person expects to make, once or repeating. Nothing here counts as spending: paying one
-- adds an ordinary expense and moves next_date on, or deletes the row if nothing more is due.
create table public.planned_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  title text check (char_length(title) <= 100),
  merchant text check (char_length(merchant) <= 60),
  -- A personal payment has a category; one for a group has the group and its category. If either is
  -- deleted the payment stays, and the app asks again when it is paid.
  category_id uuid references public.categories(id) on delete set null,
  group_id uuid references public.groups(id) on delete set null,
  group_category_id uuid references public.group_categories(id) on delete set null,
  repeat text not null default 'never' check (repeat in ('never', 'weekly', 'monthly', 'yearly')),
  -- Later dates are counted from the first, so that the 31st comes back after a shorter month.
  start_date date not null,
  next_date date not null check (next_date >= start_date),
  end_date date check (end_date >= start_date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index planned_payments_user_id_idx on public.planned_payments (user_id);
create index planned_payments_category_id_idx on public.planned_payments (category_id);
create index planned_payments_group_id_idx on public.planned_payments (group_id);
create index planned_payments_group_category_id_idx on public.planned_payments (group_category_id);

create trigger set_planned_payments_updated_at
  before update on public.planned_payments
  for each row execute function public.update_updated_at_column();

-- Only the person who made it sees it, also when it is for a group.
alter table public.planned_payments enable row level security;
revoke all on public.planned_payments from anon;

create policy "Users can view their own planned payments"
  on public.planned_payments for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can insert their own planned payments"
  on public.planned_payments for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own planned payments"
  on public.planned_payments for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own planned payments"
  on public.planned_payments for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Sync it to the person's phones.
alter publication powersync add table public.planned_payments;

-- PowerSync reads with its own role, whose name has the instance's ID, so it is looked up.
do $$
declare v_role text;
begin
  for v_role in select rolname from pg_catalog.pg_roles where rolname like 'powersync\_%' loop
    execute format('grant select on public.planned_payments to %I', v_role);
  end loop;
end $$;
