alter table public.expenses
  add column title text constraint expenses_title_length check (char_length(title) <= 100),
  add constraint expenses_description_length check (char_length(description) <= 500);

-- Text people typed so far was shown as the title, so it becomes the title.
update public.expenses
  set title = description, description = null
  where description <> '';
