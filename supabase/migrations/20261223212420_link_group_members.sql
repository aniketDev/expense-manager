-- Invitations: a member with an email and no account is an invitation to whoever has confirmed
-- that email. They accept or decline it; nobody joins a group without agreeing.
alter table public.group_members
  add column invite_declined boolean not null default false;

-- Finding a user's invitations looks members up by email alone.
create index group_members_pending_email_idx
  on public.group_members (lower(email)) where user_id is null and email is not null;

-- Changing an invited member's email starts a fresh invitation.
create function public.reset_group_invite()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    new.invite_declined := false;
  end if;
  return new;
end;
$$;

create trigger reset_group_invite
  before update of email on public.group_members
  for each row execute function public.reset_group_invite();

-- The signed-in user's open invitations. Security definer because invitees are not members yet,
-- so row-level security hides these groups from them; it returns only rows for the caller's own
-- confirmed email.
create function public.my_group_invites()
returns table (member_id uuid, group_id uuid, group_name text, invited_by text)
language sql stable security definer set search_path = '' as $$
  select m.id, g.id, g.name, coalesce(p.display_name, 'Someone')
  from auth.users u
  join public.group_members m on lower(m.email) = lower(u.email)
  join public.groups g on g.id = m.group_id
  left join public.profiles p on p.id = g.created_by
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and m.user_id is null
    and not m.invite_declined
    and not exists (
      select 1 from public.group_members mine
      where mine.group_id = m.group_id and mine.user_id = u.id
    )
  order by g.created_at;
$$;

-- Accepts (links the caller's account to the member) or declines one of the caller's invitations.
-- Returns the group's id.
create function public.respond_to_group_invite(p_member_id uuid, p_accept boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_group uuid;
begin
  select m.group_id into v_group
  from public.group_members m
  join auth.users u on lower(m.email) = lower(u.email)
  where m.id = p_member_id
    and u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and m.user_id is null
    and not m.invite_declined
  for update of m;

  if v_group is null then
    raise exception 'This invitation is no longer available' using errcode = 'P0002';
  end if;

  if not p_accept then
    update public.group_members set invite_declined = true where id = p_member_id;
  elsif exists (
    select 1 from public.group_members
    where group_id = v_group and user_id = (select auth.uid())
  ) then
    raise exception 'You are already in this group' using errcode = 'P0001';
  else
    update public.group_members set user_id = (select auth.uid()) where id = p_member_id;
  end if;
  return v_group;
end;
$$;

-- Unlinks the caller from a group they joined. Their member, expenses, shares and payments stay,
-- so the group's totals and balances don't change. The creator deletes the group instead.
create function public.leave_group(p_group_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.groups where id = p_group_id and created_by = (select auth.uid())
  ) then
    raise exception 'The group''s creator can''t leave it; delete the group instead'
      using errcode = 'P0001';
  end if;

  update public.group_members
  set user_id = null, invite_declined = true
  where group_id = p_group_id and user_id = (select auth.uid());

  if not found then
    raise exception 'You are not in this group' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.my_group_invites() from public, anon;
revoke execute on function public.respond_to_group_invite(uuid, boolean) from public, anon;
revoke execute on function public.leave_group(uuid) from public, anon;
grant execute on function public.my_group_invites() to authenticated;
grant execute on function public.respond_to_group_invite(uuid, boolean) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;

-- Members leave with leave_group, which keeps their history. Only the creator removes members,
-- and never their own row, which would leave the group without its creator.
drop policy "Group creators can remove members" on public.group_members;
create policy "Group creators can remove members" on public.group_members
  for delete to authenticated
  using (
    exists (
      select 1 from public.groups g
      where g.id = group_id and g.created_by = (select auth.uid())
    )
    and user_id is distinct from (select auth.uid())
  );
