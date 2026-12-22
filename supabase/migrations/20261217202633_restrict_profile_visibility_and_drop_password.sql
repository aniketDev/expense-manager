create function public.shares_group_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = p_user_id
  );
$$;

revoke execute on function public.shares_group_with(uuid) from public, anon;
grant execute on function public.shares_group_with(uuid) to authenticated;

drop policy "Users can view other profiles for splitting" on public.profiles;

create policy "Users can view profiles of people in their groups"
on public.profiles for select to authenticated
using (public.shares_group_with(id));

alter table public.profiles drop column password;
