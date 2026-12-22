-- Check member references when the transaction ends, so deleting a group can remove its
-- members and its expenses' shares in either order. Removing one member who is still in an
-- expense or settlement is still refused.
alter table public.group_expenses
  alter constraint group_expenses_paid_by_fkey deferrable initially deferred;
alter table public.group_expense_shares
  alter constraint group_expense_shares_member_id_fkey deferrable initially deferred;
alter table public.group_settlements
  alter constraint group_settlements_from_member_fkey deferrable initially deferred,
  alter constraint group_settlements_to_member_fkey deferrable initially deferred;
