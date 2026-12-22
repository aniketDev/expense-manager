alter table public.budgets
  drop constraint budgets_user_category_period_unique,
  add constraint budgets_user_category_period_unique
    unique nulls not distinct (user_id, category_id, period, year, month);
