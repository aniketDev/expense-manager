-- ============================================
-- CATEGORIES TABLE
-- ============================================

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  icon text not null,
  color text not null,
  is_default boolean default false not null,
  created_at timestamptz default now() not null
);

-- Index FK columns for fast JOINs
create index categories_user_id_idx on public.categories (user_id);

-- Unique constraint: one category name per user
alter table public.categories
  add constraint categories_user_id_name_unique unique (user_id, name);

-- Enable RLS
alter table public.categories enable row level security;

-- RLS Policies
create policy "Users can view their own categories"
  on public.categories for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own categories"
  on public.categories for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own categories"
  on public.categories for update
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can delete their own categories"
  on public.categories for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Trigger: seed default categories when profile is created
create or replace function public.seed_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, icon, color, is_default) values
    (new.id, 'Food & Dining',   'restaurant',    '#FF6B6B', true),
    (new.id, 'Transport',       'car',           '#4ECDC4', true),
    (new.id, 'Rent & Housing',  'home',          '#45B7D1', true),
    (new.id, 'Groceries',       'cart',          '#96CEB4', true),
    (new.id, 'Entertainment',   'film',          '#FFEAA7', true),
    (new.id, 'Health',          'medkit',        '#DDA0DD', true),
    (new.id, 'Shopping',        'bag',           '#FF8C94', true),
    (new.id, 'Subscriptions',   'phone-portrait','#A8E6CF', true),
    (new.id, 'Utilities',       'flash',         '#FFD93D', true),
    (new.id, 'Other',           'ellipsis-horizontal', '#C9CCD5', true);
  return new;
end;
$$;

create trigger on_profile_created_seed_categories
  after insert on public.profiles
  for each row execute function public.seed_default_categories();
