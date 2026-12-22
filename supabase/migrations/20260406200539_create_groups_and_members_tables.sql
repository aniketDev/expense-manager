-- ============================================
-- GROUPS TABLE
-- ============================================

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now() not null
);

create index groups_created_by_idx on public.groups (created_by);

-- ============================================
-- GROUP MEMBERS TABLE
-- ============================================

create table public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz default now() not null
);

create index group_members_group_id_idx on public.group_members (group_id);
create index group_members_user_id_idx on public.group_members (user_id);

alter table public.group_members
  add constraint group_members_group_user_unique unique (group_id, user_id);

-- ============================================
-- HELPER FUNCTION (now group_members exists)
-- ============================================

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = (select auth.uid())
  );
$$;

-- ============================================
-- GROUPS RLS
-- ============================================
alter table public.groups enable row level security;

create policy "Group members can view group"
  on public.groups for select
  to authenticated
  using ((select public.is_group_member(id)));

create policy "Users can create groups"
  on public.groups for insert
  to authenticated
  with check ((select auth.uid()) = created_by);

create policy "Group creator can update group"
  on public.groups for update
  to authenticated
  using ((select auth.uid()) = created_by);

create policy "Group creator can delete group"
  on public.groups for delete
  to authenticated
  using ((select auth.uid()) = created_by);

-- ============================================
-- GROUP MEMBERS RLS
-- ============================================
alter table public.group_members enable row level security;

create policy "Users can view group members of their groups"
  on public.group_members for select
  to authenticated
  using ((select public.is_group_member(group_id)));

create policy "Group creators can add members"
  on public.group_members for insert
  to authenticated
  with check (
    exists (
      select 1 from public.groups
      where id = group_id and created_by = (select auth.uid())
    )
    or user_id = (select auth.uid())
  );

create policy "Group creators can remove members"
  on public.group_members for delete
  to authenticated
  using (
    exists (
      select 1 from public.groups
      where id = group_id and created_by = (select auth.uid())
    )
    or user_id = (select auth.uid())
  );
