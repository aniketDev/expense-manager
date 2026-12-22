drop table public.expense_splits;
drop table public.settlements;

create table public.group_expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  paid_by uuid not null references public.group_members(id),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  amount numeric(12,2) not null check (amount > 0),
  split_type text not null check (split_type in ('equal', 'exact', 'percent')),
  expense_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index group_expenses_group_date on public.group_expenses (group_id, expense_date desc);
create index group_expenses_paid_by on public.group_expenses (paid_by);
create trigger set_group_expenses_updated_at before update on public.group_expenses
  for each row execute function public.update_updated_at_column();

create table public.group_expense_shares (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.group_expenses(id) on delete cascade,
  member_id uuid not null references public.group_members(id),
  amount numeric(12,2) not null check (amount >= 0),
  percent numeric(5,2) check (percent between 0 and 100),
  category_id uuid references public.categories(id) on delete set null,
  unique (expense_id, member_id)
);
create index group_expense_shares_member on public.group_expense_shares (member_id);
create index group_expense_shares_category on public.group_expense_shares (category_id);

create table public.group_settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  from_member uuid not null references public.group_members(id),
  to_member uuid not null references public.group_members(id),
  amount numeric(12,2) not null check (amount > 0),
  settled_on date not null default current_date,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_member <> to_member)
);
create index group_settlements_group on public.group_settlements (group_id);
create index group_settlements_from on public.group_settlements (from_member);
create index group_settlements_to on public.group_settlements (to_member);

alter table public.group_expenses enable row level security;
alter table public.group_expense_shares enable row level security;
alter table public.group_settlements enable row level security;

create function public.can_edit_group_expense(p_expense_id uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.group_expenses e join public.groups g on g.id = e.group_id
    where e.id = p_expense_id and (select auth.uid()) in (e.created_by, g.created_by)
  );
$$;

create policy "Members can view group expenses" on public.group_expenses for select to authenticated
  using ((select public.is_group_member(group_id)));
create policy "Members can add group expenses" on public.group_expenses for insert to authenticated
  with check ((select public.is_group_member(group_id)) and created_by = (select auth.uid()));
create policy "Adder or group creator can edit group expenses" on public.group_expenses for update to authenticated
  using (created_by = (select auth.uid()) or exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid())))
  with check ((select public.is_group_member(group_id)));
create policy "Adder or group creator can delete group expenses" on public.group_expenses for delete to authenticated
  using (created_by = (select auth.uid()) or exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid())));

create policy "Members can view shares" on public.group_expense_shares for select to authenticated
  using (exists (select 1 from public.group_expenses e where e.id = expense_id));
create policy "Editors can add shares" on public.group_expense_shares for insert to authenticated
  with check ((select public.can_edit_group_expense(expense_id)));
create policy "Editors can remove shares" on public.group_expense_shares for delete to authenticated
  using ((select public.can_edit_group_expense(expense_id)));
create policy "Editors and the share's member can edit shares" on public.group_expense_shares for update to authenticated
  using ((select public.can_edit_group_expense(expense_id))
         or exists (select 1 from public.group_members m where m.id = member_id and m.user_id = (select auth.uid())))
  with check ((select public.can_edit_group_expense(expense_id))
         or exists (select 1 from public.group_members m where m.id = member_id and m.user_id = (select auth.uid())));

create policy "Members can view settlements" on public.group_settlements for select to authenticated
  using ((select public.is_group_member(group_id)));
create policy "Members can record settlements" on public.group_settlements for insert to authenticated
  with check ((select public.is_group_member(group_id)) and created_by = (select auth.uid()));
create policy "Recorder or group creator can delete settlements" on public.group_settlements for delete to authenticated
  using (created_by = (select auth.uid()) or exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid())));

create function public.check_group_expense() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.group_id <> old.group_id then
    raise exception 'An expense can''t move to another group' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.group_members where id = new.paid_by and group_id = new.group_id) then
    raise exception 'The payer must be in the group' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_group_expense before insert or update on public.group_expenses
  for each row execute function public.check_group_expense();

create function public.check_group_settlement() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (select count(*) from public.group_members
      where group_id = new.group_id and id in (new.from_member, new.to_member)) <> 2 then
    raise exception 'Both people must be in the group' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_group_settlement before insert on public.group_settlements
  for each row execute function public.check_group_settlement();

create function public.check_group_expense_share() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_member public.group_members;
begin
  select m.* into v_member from public.group_members m
    join public.group_expenses e on e.group_id = m.group_id
    where m.id = new.member_id and e.id = new.expense_id;
  if not found then
    raise exception 'Everyone sharing an expense must be in its group' using errcode = 'check_violation';
  end if;
  if tg_op = 'UPDATE' and not public.can_edit_group_expense(new.expense_id)
     and (new.amount, new.percent, new.member_id, new.expense_id) is distinct from (old.amount, old.percent, old.member_id, old.expense_id) then
    raise exception 'Only the person who added this expense can change the split' using errcode = '42501';
  end if;
  if new.category_id is not null
     and (tg_op = 'INSERT' or new.category_id is distinct from old.category_id)
     and (v_member.user_id is distinct from (select auth.uid())
          or not exists (select 1 from public.categories c where c.id = new.category_id and c.user_id = v_member.user_id)) then
    raise exception 'You can only choose a category for your own share' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger check_group_expense_share before insert or update on public.group_expense_shares
  for each row execute function public.check_group_expense_share();

create function public.check_group_expense_total() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_expense uuid;
  v_amount numeric;
  v_total numeric;
  v_count int;
begin
  if tg_table_name = 'group_expenses' then v_expense := new.id;
  elsif tg_op = 'DELETE' then v_expense := old.expense_id;
  else v_expense := new.expense_id;
  end if;
  select amount into v_amount from public.group_expenses where id = v_expense;
  if not found then return null; end if;
  select coalesce(sum(amount), 0), count(*) into v_total, v_count
    from public.group_expense_shares where expense_id = v_expense;
  if v_count = 0 or v_total <> v_amount then
    raise exception 'The shares must add up to the expense amount' using errcode = 'check_violation';
  end if;
  return null;
end $$;
create constraint trigger check_group_expense_total after insert or update of amount on public.group_expenses
  deferrable initially deferred for each row execute function public.check_group_expense_total();
create constraint trigger check_group_expense_share_total after insert or update or delete on public.group_expense_shares
  deferrable initially deferred for each row execute function public.check_group_expense_total();

create function public.save_group_expense(
  p_id uuid, p_group_id uuid, p_title text, p_amount numeric, p_paid_by uuid,
  p_split_type text, p_expense_date date, p_shares jsonb
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.group_expenses (group_id, paid_by, title, amount, split_type, expense_date)
      values (p_group_id, p_paid_by, btrim(p_title), p_amount, p_split_type, p_expense_date)
      returning id into v_id;
  else
    update public.group_expenses
      set paid_by = p_paid_by, title = btrim(p_title), amount = p_amount,
          split_type = p_split_type, expense_date = p_expense_date
      where id = v_id;
    if not found then
      raise exception 'You can''t change this expense' using errcode = '42501';
    end if;
  end if;
  delete from public.group_expense_shares
    where expense_id = v_id
      and member_id not in (select (s->>'member_id')::uuid from jsonb_array_elements(p_shares) s);
  insert into public.group_expense_shares (expense_id, member_id, amount, percent, category_id)
    select v_id, (s->>'member_id')::uuid, (s->>'amount')::numeric, (s->>'percent')::numeric, (s->>'category_id')::uuid
    from jsonb_array_elements(p_shares) s
  on conflict (expense_id, member_id) do update
    set amount = excluded.amount, percent = excluded.percent,
        category_id = coalesce(excluded.category_id, public.group_expense_shares.category_id);
  return v_id;
end $$;
