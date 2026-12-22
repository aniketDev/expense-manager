alter table public.groups
  add column budget_period text not null default 'monthly' check (budget_period in ('monthly', 'total')),
  add column budget_amount numeric(12,2) check (budget_amount > 0),
  add constraint groups_name_length check (char_length(btrim(name)) between 1 and 50);

alter table public.group_members
  alter column user_id drop not null,
  add column display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  add column email text check (char_length(email) <= 254);
create unique index group_members_group_email_unique
  on public.group_members (group_id, lower(email)) where email is not null;

drop policy "Group creators can add members" on public.group_members;
create policy "Group creators can add members" on public.group_members for insert to authenticated
  with check (
    exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid()))
    and (user_id is null or user_id = (select auth.uid()))
  );
create policy "Group creators can edit members" on public.group_members for update to authenticated
  using (exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid())))
  with check (
    exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid()))
    and (user_id is null or user_id = (select auth.uid()))
  );

drop policy "Group members can view group" on public.groups;
create policy "Group members can view group" on public.groups for select to authenticated
  using (created_by = (select auth.uid()) or (select public.is_group_member(id)));
drop policy "Group creator can update group" on public.groups;
create policy "Group creator can update group" on public.groups for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));

create function public.create_group(p_name text, p_budget_period text, p_budget_amount numeric, p_members jsonb)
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
  return v_group;
end;
$$;
