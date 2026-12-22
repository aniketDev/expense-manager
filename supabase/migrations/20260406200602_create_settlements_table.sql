-- ============================================
-- SETTLEMENTS TABLE
-- ============================================

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  payer_id uuid not null references public.profiles(id) on delete cascade,
  payee_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  note text,
  group_id uuid references public.groups(id) on delete set null,
  settled_at timestamptz default now() not null,
  -- A person cannot settle with themselves
  constraint settlements_no_self_payment check (payer_id != payee_id)
);

-- Indexes
create index settlements_payer_id_idx on public.settlements (payer_id);
create index settlements_payee_id_idx on public.settlements (payee_id);
create index settlements_group_id_idx on public.settlements (group_id);
-- Index for settlement history between two users
create index settlements_payer_payee_idx on public.settlements (payer_id, payee_id, settled_at desc);

-- Enable RLS
alter table public.settlements enable row level security;

-- RLS: users can view settlements where they are payer or payee
create policy "Users can view their settlements"
  on public.settlements for select
  to authenticated
  using (
    (select auth.uid()) = payer_id
    or (select auth.uid()) = payee_id
  );

-- RLS: payer can create settlements
create policy "Payers can create settlements"
  on public.settlements for insert
  to authenticated
  with check ((select auth.uid()) = payer_id);

-- RLS: payer can update settlements
create policy "Payers can update settlements"
  on public.settlements for update
  to authenticated
  using ((select auth.uid()) = payer_id);

-- RLS: payer can delete settlements
create policy "Payers can delete settlements"
  on public.settlements for delete
  to authenticated
  using ((select auth.uid()) = payer_id);

-- Enable Supabase Realtime on this table for instant settlement notifications
alter publication supabase_realtime add table public.settlements;
