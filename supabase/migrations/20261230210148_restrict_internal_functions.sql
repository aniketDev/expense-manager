-- These run with the owner's rights, and Postgres lets everyone call a new function.

-- Only triggers use these two, which don't need the permission.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.seed_default_categories() from public, anon, authenticated;

-- The policies for groups call this as the signed-in user, who keeps the permission.
revoke execute on function public.is_group_member(uuid) from public, anon;
