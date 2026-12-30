-- Deleting an account from the app. Shared groups outlive it, so that other people's balances stay
-- right: the person becomes "Former member", and a group they created passes to someone else.

-- Who takes over a group when its creator deletes their account: the joined member added earliest.
create function private.next_group_owner(p_group_id uuid, p_leaving uuid)
returns table (user_id uuid, display_name text)
language sql stable set search_path = '' as $$
  select m.user_id, m.display_name from public.group_members m
  where m.group_id = p_group_id and m.user_id is not null and m.user_id <> p_leaving
  order by m.joined_at, m.id limit 1;
$$;

-- What deleting the caller's account would do to each of their groups: 'deleted' when nobody else
-- has joined, 'passed' to a new owner, or 'kept' when someone else created it.
create function public.account_deletion_preview()
returns table (group_id uuid, group_name text, outcome text, new_owner text)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name,
    case when g.created_by <> (select auth.uid()) then 'kept'
      when o.user_id is null then 'deleted' else 'passed' end,
    case when g.created_by = (select auth.uid()) then o.display_name end
  from public.groups g
  left join lateral private.next_group_owner(g.id, (select auth.uid())) o on true
  where g.created_by = (select auth.uid()) or exists (
    select 1 from public.group_members m where m.group_id = g.id and m.user_id = (select auth.uid()))
  order by g.created_at;
$$;

-- Deletes the caller's account and personal data, all or nothing. Security definer because it
-- reaches auth.users and other people's groups; it only ever acts on the caller.
create function public.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_email text;
  v_member record;
  v_name text;
  v_number int;
begin
  if v_user is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  -- An unlocked phone is not enough: the password must have been entered just now.
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as entry
    where entry ->> 'method' = 'password'
      and to_timestamp((entry ->> 'timestamp')::bigint) > now() - interval '5 minutes'
  ) then
    raise exception 'Enter your password again to delete your account' using errcode = '42501';
  end if;
  select email into v_email from auth.users where id = v_user for update;
  if not found then return; end if;

  perform 1 from public.groups where created_by = v_user for update;
  update public.groups g set created_by = o.user_id
  from (select id, (private.next_group_owner(id, v_user)).user_id
        from public.groups where created_by = v_user) o
  where g.id = o.id and o.user_id is not null;
  -- Nobody else has joined the ones that are left.
  delete from public.groups where created_by = v_user;

  for v_member in select id, group_id from public.group_members where user_id = v_user loop
    v_name := 'Former member'; v_number := 1;
    while exists (select 1 from public.group_members
      where group_id = v_member.group_id and display_name = v_name) loop
      v_number := v_number + 1; v_name := 'Former member ' || v_number;
    end loop;
    update public.group_members
    set user_id = null, email = null, display_name = v_name where id = v_member.id;
  end loop;
  -- Invitations, and groups they left before.
  update public.group_members set email = null where lower(email) = lower(v_email);

  -- Before the categories, which can't be deleted while they have expenses.
  delete from public.expenses where user_id = v_user;
  -- Everything else that is theirs goes with the account.
  delete from auth.users where id = v_user;
end $$;

revoke execute on function private.next_group_owner(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.account_deletion_preview() from public, anon;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.account_deletion_preview() to authenticated;
grant execute on function public.delete_account() to authenticated;
