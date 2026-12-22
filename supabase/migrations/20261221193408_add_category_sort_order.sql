alter table public.categories
  add column sort_order integer not null default 0;

-- Keep everyone's current order, which is alphabetical.
update public.categories c
  set sort_order = r.n
  from (select id, row_number() over (partition by user_id order by name) - 1 as n
        from public.categories) r
  where c.id = r.id;
