-- Where an expense was paid: optional, on personal and group expenses.
alter table public.expenses add column merchant text
  constraint expenses_merchant_length check (char_length(merchant) <= 60);
alter table public.group_expenses add column merchant text
  constraint group_expenses_merchant_check check (char_length(btrim(merchant)) between 1 and 60);

-- The merchant comes last and is optional, so that versions of the app without it keep working.
-- They send none, which leaves a saved merchant as it is; an empty one removes it.
drop function public.save_group_expense(uuid, uuid, text, uuid, numeric, uuid, text, date, jsonb);
create function public.save_group_expense(
  p_id uuid, p_group_id uuid, p_title text, p_category_id uuid, p_amount numeric, p_paid_by uuid,
  p_split_type text, p_expense_date date, p_shares jsonb, p_merchant text default null
) returns uuid
language plpgsql
set search_path to ''
as $function$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.group_expenses
        (group_id, paid_by, title, merchant, category_id, amount, split_type, expense_date)
      values (p_group_id, p_paid_by, nullif(btrim(p_title), ''), nullif(btrim(p_merchant), ''),
        p_category_id, p_amount, p_split_type, p_expense_date)
      returning id into v_id;
  else
    update public.group_expenses
      set paid_by = p_paid_by, title = nullif(btrim(p_title), ''),
          merchant = case when p_merchant is null then merchant else nullif(btrim(p_merchant), '') end,
          category_id = p_category_id, amount = p_amount, split_type = p_split_type,
          expense_date = p_expense_date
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
end $function$;

-- Notifications name an expense by its merchant, then its note, then its category.
create or replace function private.notify_expense_share()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_share public.group_expense_shares := case when tg_op = 'DELETE' then old else new end;
  v_expense record;
  v_user uuid;
  v_actor text;
  v_body text;
begin
  select e.id, e.group_id, e.amount, e.created_at, g.name as group_name,
      coalesce(e.merchant, e.title, c.name, 'an expense') as title
    into v_expense
    from public.group_expenses e
    join public.groups g on g.id = e.group_id
    left join public.group_categories c on c.id = e.category_id
    where e.id = v_share.expense_id;
  -- The whole expense was deleted, which has its own message.
  if not found then return null; end if;

  select user_id into v_user from public.group_members where id = v_share.member_id;
  if v_user is null then return null; end if;
  v_actor := private.actor_name(v_expense.group_id);

  if tg_op = 'DELETE' then
    if old.amount = 0 then return null; end if;
    v_body := format('%s took you out of %s. You no longer share it.', v_actor, v_expense.title);
  elsif tg_op = 'UPDATE' then
    if new.amount = old.amount then return null; end if;
    v_body := format('%s changed %s, %s. Your share is now %s.', v_actor, v_expense.title,
      private.rupees(v_expense.amount), private.rupees(new.amount));
  elsif new.amount = 0 then return null;
  -- An expense and its first shares are saved in one transaction, so they have the same time.
  elsif v_expense.created_at = now() then
    v_body := format('%s added %s, %s. Your share is %s.', v_actor, v_expense.title,
      private.rupees(v_expense.amount), private.rupees(new.amount));
  else
    v_body := format('%s added you to %s, %s. Your share is %s.', v_actor, v_expense.title,
      private.rupees(v_expense.amount), private.rupees(new.amount));
  end if;

  perform private.notify(v_user, 'expenses', v_expense.group_id, v_expense.group_name, v_body,
    format('/group/%s/expense/%s', v_expense.group_id, v_expense.id));
  return null;
exception when others then
  raise warning 'Could not notify about a share: %', sqlerrm;
  return null;
end $function$;

create or replace function private.notify_expense_deleted()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_group_name text;
  v_title text;
  v_share record;
begin
  -- Not when the whole group is being deleted.
  select name into v_group_name from public.groups where id = old.group_id;
  if not found then return old; end if;
  v_title := coalesce(old.merchant, old.title,
    (select name from public.group_categories where id = old.category_id), 'an expense');

  for v_share in
    select m.user_id, s.amount from public.group_expense_shares s
    join public.group_members m on m.id = s.member_id
    where s.expense_id = old.id and m.user_id is not null and s.amount > 0
  loop
    perform private.notify(v_share.user_id, 'expenses', old.group_id, v_group_name,
      format('%s deleted %s. Your share was %s.', private.actor_name(old.group_id), v_title,
        private.rupees(v_share.amount)),
      format('/group/%s', old.group_id));
  end loop;
  return old;
exception when others then
  raise warning 'Could not notify about a deleted expense: %', sqlerrm;
  return old;
end $function$;
