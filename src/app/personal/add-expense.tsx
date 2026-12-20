import { ExpenseForm } from '@/components/expense-form';
import { useAuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/utils/supabase';

export default function AddPersonalExpense() {
  const { session } = useAuthContext();
  if (!session) return null;

  return (
    <ExpenseForm
      title="Add Expense"
      submitLabel="Save Expense"
      onSave={(fields) => supabase.from('expenses').insert({ ...fields, user_id: session.user.id })}
    />
  );
}
