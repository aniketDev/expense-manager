create table public.group_categories (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  icon text not null,
  color text not null,
  sort_order integer not null default 0,
  budget_amount numeric(12,2) check (budget_amount > 0),
  created_at timestamptz not null default now()
);
create unique index group_categories_group_name on public.group_categories (group_id, lower(name));
alter table public.group_categories enable row level security;
create policy "Members can view group categories" on public.group_categories for select to authenticated
  using ((select public.is_group_member(group_id)));
create policy "Members can add group categories" on public.group_categories for insert to authenticated
  with check ((select public.is_group_member(group_id)));
create policy "Members can edit group categories" on public.group_categories for update to authenticated
  using ((select public.is_group_member(group_id))) with check ((select public.is_group_member(group_id)));
create policy "Members can delete group categories" on public.group_categories for delete to authenticated
  using ((select public.is_group_member(group_id)));

create function public.keep_group_category_group() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.group_id <> old.group_id then
    raise exception 'A category can''t move to another group' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger keep_group_category_group before update on public.group_categories
  for each row execute function public.keep_group_category_group();

alter table public.group_expenses
  add column category_id uuid not null references public.group_categories(id) deferrable initially deferred,
  alter column title drop not null;
create index group_expenses_category on public.group_expenses (category_id);
create index group_expenses_created_by on public.group_expenses (created_by);
create index group_settlements_created_by on public.group_settlements (created_by);

alter table public.group_expense_shares drop column category_id;
drop policy "Editors and the share's member can edit shares" on public.group_expense_shares;
create policy "Editors can edit shares" on public.group_expense_shares for update to authenticated
  using ((select public.can_edit_group_expense(expense_id)))
  with check ((select public.can_edit_group_expense(expense_id)));

create or replace function public.check_group_expense() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.group_id <> old.group_id then
    raise exception 'An expense can''t move to another group' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.group_members where id = new.paid_by and group_id = new.group_id) then
    raise exception 'The payer must be in the group' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.group_categories where id = new.category_id and group_id = new.group_id) then
    raise exception 'The category must belong to the group' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create or replace function public.check_group_expense_share() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (
    select 1 from public.group_members m join public.group_expenses e on e.group_id = m.group_id
    where m.id = new.member_id and e.id = new.expense_id
  ) then
    raise exception 'Everyone sharing an expense must be in its group' using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop function public.save_group_expense(uuid, uuid, text, numeric, uuid, text, date, jsonb);
create function public.save_group_expense(
  p_id uuid, p_group_id uuid, p_title text, p_category_id uuid, p_amount numeric, p_paid_by uuid,
  p_split_type text, p_expense_date date, p_shares jsonb
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.group_expenses (group_id, paid_by, title, category_id, amount, split_type, expense_date)
      values (p_group_id, p_paid_by, nullif(btrim(p_title), ''), p_category_id, p_amount, p_split_type, p_expense_date)
      returning id into v_id;
  else
    update public.group_expenses
      set paid_by = p_paid_by, title = nullif(btrim(p_title), ''), category_id = p_category_id,
          amount = p_amount, split_type = p_split_type, expense_date = p_expense_date
      where id = v_id;
    if not found then
      raise exception 'You can''t change this expense' using errcode = '42501';
    end if;
  end if;
  delete from public.group_expense_shares
    where expense_id = v_id
      and member_id not in (select (s->>'member_id')::uuid from jsonb_array_elements(p_shares) s);
  insert into public.group_expense_shares (expense_id, member_id, amount, percent)
    select v_id, (s->>'member_id')::uuid, (s->>'amount')::numeric, (s->>'percent')::numeric
    from jsonb_array_elements(p_shares) s
  on conflict (expense_id, member_id) do update
    set amount = excluded.amount, percent = excluded.percent;
  return v_id;
end $$;

create or replace function public.create_group(p_name text, p_budget_period text, p_budget_amount numeric, p_members jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_group uuid;
begin
  insert into public.groups (name, created_by, budget_period, budget_amount)
    values (btrim(p_name), (select auth.uid()), p_budget_period, p_budget_amount)
    returning id into v_group;
  insert into public.group_members (group_id, user_id, display_name)
    select v_group, p.id, coalesce(p.display_name, 'You') from public.profiles p where p.id = (select auth.uid());
  insert into public.group_members (group_id, display_name, email)
    select v_group, btrim(m->>'name'), nullif(lower(btrim(m->>'email')), '')
    from jsonb_array_elements(coalesce(p_members, '[]'::jsonb)) m;
  insert into public.group_categories (group_id, name, icon, color, sort_order)
    select v_group, name, icon, color, (row_number() over (order by name)) - 1
    from (values
      ('Food & Dining', 'restaurant', '#FF6B6B'), ('Transport', 'car', '#4ECDC4'),
      ('Rent & Housing', 'home', '#45B7D1'), ('Groceries', 'cart', '#96CEB4'),
      ('Entertainment', 'film', '#FFEAA7'), ('Health', 'medkit', '#DDA0DD'),
      ('Shopping', 'bag', '#FF8C94'), ('Subscriptions', 'phone-portrait', '#A8E6CF'),
      ('Utilities', 'flash', '#FFD93D'), ('Other', 'ellipsis-horizontal', '#C9CCD5')
    ) d(name, icon, color);
  return v_group;
end $$;
