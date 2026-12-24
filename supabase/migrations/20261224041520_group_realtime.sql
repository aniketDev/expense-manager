-- Stream group changes to signed-in members, so other members' edits appear without reloading.
-- Realtime sends inserts and updates only to users whose row-level security lets them read the row.
alter publication supabase_realtime
  add table public.groups, public.group_members, public.group_categories,
            public.group_expenses, public.group_settlements;
