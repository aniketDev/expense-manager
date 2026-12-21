import { ExpenseForm } from '@/components/expense-form';
import { useAuthContext } from '@/hooks/use-auth-context';
import { warnIfOverBudget } from '@/utils/budget-warning';
import { supabase } from '@/utils/supabase';

export default function AddPersonalExpense() {
  const { session } = useAuthContext();
  if (!session) return null;
  const userId = session.user.id;

  return (
    <ExpenseForm
      title="Add Expense"
      submitLabel="Save Expense"
      onSave={async (fields) => {
        const result = await supabase.from('expenses').insert({ ...fields, user_id: userId });
        // Not awaited: the form closes while the check runs.
        if (!result.error) {
          warnIfOverBudget(userId, {
            amount: fields.amount,
            category_id: fields.category_id,
            expense_date: fields.expense_date!,
          });
        }
        return result;
      }}
    />
  );
}
