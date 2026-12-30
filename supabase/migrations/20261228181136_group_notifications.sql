-- Push notifications about groups. Triggers work out who should hear about a change and hand the
-- messages to Expo's push service with pg_net, which sends them after the change is committed.
-- Nothing here may stop a change from being saved, so every trigger swallows its own errors.
create extension if not exists pg_net with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

-- What each person wants to hear about. No row means everything.
create table public.notification_settings (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  expenses boolean not null default true,
  payments boolean not null default true,
  budgets boolean not null default true,
  invitations boolean not null default true
);
alter table public.notification_settings enable row level security;
revoke all on public.notification_settings from anon;
create policy "People can view their notification settings" on public.notification_settings
  for select to authenticated using (user_id = (select auth.uid()));
create policy "People can add their notification settings" on public.notification_settings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "People can change their notification settings" on public.notification_settings
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Groups a person hears nothing from.
create table public.muted_groups (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  primary key (user_id, group_id)
);
create index muted_groups_group on public.muted_groups (group_id);
alter table public.muted_groups enable row level security;
revoke all on public.muted_groups from anon;
create policy "People can view the groups they muted" on public.muted_groups
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Members can mute their groups" on public.muted_groups
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_group_member(group_id)));
create policy "People can unmute groups" on public.muted_groups
  for delete to authenticated using (user_id = (select auth.uid()));

-- The phones to send to. Only reached through the functions below.
create table private.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index push_tokens_user on private.push_tokens (user_id);
alter table private.push_tokens enable row level security;

-- Which phones each request went to, to forget the ones Expo says no longer have the app.
create table private.push_requests (
  request_id bigint primary key,
  tokens text[] not null,
  created_at timestamptz not null default now()
);
alter table private.push_requests enable row level security;

-- Security definer because a phone may have belonged to someone else's account before.
create function public.register_push_token(p_token text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_token !~ '^Expo(nent)?PushToken\[[^\]]{1,200}\]$' then
    raise exception 'Not a push token' using errcode = 'check_violation';
  end if;
  insert into private.push_tokens (token, user_id) values (p_token, (select auth.uid()))
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end $$;

-- Also for people who have signed out, whose phone must stop getting the account's messages.
-- Knowing the token, which only the phone does, is what allows it.
create function public.remove_push_token(p_token text)
returns void language sql security definer set search_path = '' as $$
  delete from private.push_tokens where token = p_token;
$$;

revoke execute on function public.register_push_token(text) from public, anon;
revoke execute on function public.remove_push_token(text) from public;
grant execute on function public.register_push_token(text) to authenticated;
grant execute on function public.remove_push_token(text) to anon, authenticated;

-- Rupees as the app writes them: ₹12,34,567, with paise only when there are some.
create function private.rupees(p_amount numeric) returns text
language sql immutable set search_path = '' as $$
  select '₹'
    || case when length(whole) > 3
         then regexp_replace(left(whole, -3), '(\d)(?=(\d\d)+$)', '\1,', 'g') || ',' || right(whole, 3)
         else whole end
    || case when paise = '00' then '' else '.' || paise end
  from (
    select split_part(value, '.', 1) as whole, split_part(value, '.', 2) as paise
    from (select round(p_amount, 2)::text as value) v
  ) parts;
$$;

-- What the person making the change is called in the group.
create function private.actor_name(p_group_id uuid) returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select display_name from public.group_members
     where group_id = p_group_id and user_id = (select auth.uid()) limit 1),
    (select display_name from public.profiles where id = (select auth.uid())),
    'Someone');
$$;

-- Forgets phones that no longer have the app, from Expo's answers to earlier messages.
create function private.forget_dead_push_tokens() returns void
language plpgsql set search_path = '' as $$
begin
  delete from private.push_tokens where token in (
    select r.tokens[t.position]
    from private.push_requests r
    join net._http_response h on h.id = r.request_id and h.status_code = 200
    cross join lateral jsonb_array_elements(h.content::jsonb -> 'data')
      with ordinality as t(ticket, position)
    where t.ticket -> 'details' ->> 'error' = 'DeviceNotRegistered'
      and r.created_at > now() - interval '6 hours'
  );
  delete from private.push_requests r
  where r.created_at < now() - interval '6 hours'
     or exists (select 1 from net._http_response h where h.id = r.request_id);
exception when others then
  delete from private.push_requests where created_at < now() - interval '6 hours';
end $$;

-- Sends to all of a person's phones, unless they made the change themselves or turned it off.
create function private.notify(
  p_user_id uuid, p_kind text, p_group_id uuid, p_title text, p_body text, p_url text
) returns void language plpgsql set search_path = '' as $$
declare
  v_tokens text[];
  v_request bigint;
begin
  if p_user_id is null or p_user_id = (select auth.uid()) then return; end if;
  if exists (
    select 1 from public.notification_settings s
    where s.user_id = p_user_id and not case p_kind
      when 'expenses' then s.expenses when 'payments' then s.payments
      when 'budgets' then s.budgets when 'invitations' then s.invitations end
  ) or exists (
    select 1 from public.muted_groups where user_id = p_user_id and group_id = p_group_id
  ) then return; end if;

  perform private.forget_dead_push_tokens();
  select array_agg(token) into v_tokens from (
    select token from private.push_tokens where user_id = p_user_id
    order by updated_at desc limit 20
  ) recent;
  if v_tokens is null then return; end if;

  v_request := net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := (
      select jsonb_agg(jsonb_build_object(
        'to', token, 'title', p_title, 'body', p_body, 'channelId', 'groups', 'sound', 'default',
        'data', jsonb_build_object('url', p_url)
      ) order by position)
      from unnest(v_tokens) with ordinality as t(token, position)
    ),
    timeout_milliseconds := 10000
  );
  insert into private.push_requests (request_id, tokens) values (v_request, v_tokens);
end $$;

-- An expense was added, or someone's share of it changed. One share is one person's message.
create function private.notify_expense_share() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_share public.group_expense_shares := case when tg_op = 'DELETE' then old else new end;
  v_expense record;
  v_user uuid;
  v_actor text;
  v_body text;
begin
  select e.id, e.group_id, e.amount, e.created_at, g.name as group_name,
      coalesce(e.title, c.name, 'an expense') as title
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
end $$;
create trigger notify_expense_share after insert or update or delete on public.group_expense_shares
  for each row execute function private.notify_expense_share();

-- Before the expense is deleted, while its shares are still there.
create function private.notify_expense_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_group_name text;
  v_title text;
  v_share record;
begin
  -- Not when the whole group is being deleted.
  select name into v_group_name from public.groups where id = old.group_id;
  if not found then return old; end if;
  v_title := coalesce(old.title,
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
end $$;
create trigger notify_expense_deleted before delete on public.group_expenses
  for each row execute function private.notify_expense_deleted();

-- An expense took the group's overall budget past 75%, as in the app, or past all of it.
create function private.notify_group_budget() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_group public.groups;
  v_month date := date_trunc('month', new.expense_date)::date;
  v_after numeric;
  v_before numeric;
  v_body text;
  v_user uuid;
begin
  select * into v_group from public.groups where id = new.group_id;
  if v_group.budget_amount is null then return null; end if;
  -- An old month's budget is no news. The app is for India, so its months are too.
  if v_group.budget_period = 'monthly'
     and v_month <> date_trunc('month', now() at time zone 'Asia/Kolkata')::date then
    return null;
  end if;

  select sum(amount) into v_after from public.group_expenses
    where group_id = new.group_id and (v_group.budget_period <> 'monthly'
      or (expense_date >= v_month and expense_date < v_month + interval '1 month'));
  v_before := v_after - new.amount;
  if tg_op = 'UPDATE' and (v_group.budget_period <> 'monthly'
     or date_trunc('month', old.expense_date)::date = v_month) then
    v_before := v_before + old.amount;
  end if;

  if v_after > v_group.budget_amount and v_before <= v_group.budget_amount then
    v_body := format('The budget of %s is over by %s.', private.rupees(v_group.budget_amount),
      private.rupees(v_after - v_group.budget_amount));
  elsif v_after <= v_group.budget_amount and v_after >= v_group.budget_amount * 0.75
     and v_before < v_group.budget_amount * 0.75 then
    v_body := format('The budget is nearly used: %s left of %s.',
      private.rupees(v_group.budget_amount - v_after), private.rupees(v_group.budget_amount));
  else return null;
  end if;

  for v_user in
    select user_id from public.group_members where group_id = new.group_id and user_id is not null
  loop
    perform private.notify(v_user, 'budgets', v_group.id, v_group.name, v_body,
      format('/group/%s', v_group.id));
  end loop;
  return null;
exception when others then
  raise warning 'Could not notify about a budget: %', sqlerrm;
  return null;
end $$;
create trigger notify_group_budget after insert or update of amount, expense_date on public.group_expenses
  for each row execute function private.notify_group_budget();

-- A payment was recorded: tells the people it is between.
create function private.notify_settlement() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_group_name text;
  v_from public.group_members;
  v_to public.group_members;
  v_actor text := private.actor_name(new.group_id);
  v_url text := format('/group/%s', new.group_id);
begin
  select name into v_group_name from public.groups where id = new.group_id;
  select * into v_from from public.group_members where id = new.from_member;
  select * into v_to from public.group_members where id = new.to_member;

  perform private.notify(v_to.user_id, 'payments', new.group_id, v_group_name,
    case when v_from.user_id = (select auth.uid())
      then format('%s recorded a payment of %s to you.', v_actor, private.rupees(new.amount))
      else format('%s recorded a payment of %s from %s to you.', v_actor,
        private.rupees(new.amount), v_from.display_name) end, v_url);
  perform private.notify(v_from.user_id, 'payments', new.group_id, v_group_name,
    case when v_to.user_id = (select auth.uid())
      then format('%s recorded your payment of %s to them.', v_actor, private.rupees(new.amount))
      else format('%s recorded your payment of %s to %s.', v_actor,
        private.rupees(new.amount), v_to.display_name) end, v_url);
  return null;
exception when others then
  raise warning 'Could not notify about a payment: %', sqlerrm;
  return null;
end $$;
create trigger notify_settlement after insert on public.group_settlements
  for each row execute function private.notify_settlement();

-- Someone with an account was invited by their confirmed email, as in my_group_invites().
create function private.notify_group_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_group public.groups;
  v_user uuid;
begin
  if new.user_id is not null or new.email is null or new.invite_declined then return null; end if;
  if tg_op = 'UPDATE' and new.email is not distinct from old.email then return null; end if;

  select id into v_user from auth.users
    where lower(email) = lower(new.email) and email_confirmed_at is not null limit 1;
  if v_user is null or exists (
    select 1 from public.group_members where group_id = new.group_id and user_id = v_user
  ) then return null; end if;

  select * into v_group from public.groups where id = new.group_id;
  perform private.notify(v_user, 'invitations', new.group_id, format('Join %s?', v_group.name),
    format('%s invited you to share expenses.', private.actor_name(new.group_id)), '/groups');
  return null;
exception when others then
  raise warning 'Could not notify about an invitation: %', sqlerrm;
  return null;
end $$;
create trigger notify_group_invite after insert or update of email on public.group_members
  for each row execute function private.notify_group_invite();

revoke execute on all functions in schema private from public, anon, authenticated;
