import { ExpenseForm } from '@/components/expense-form';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { warnIfOverBudget } from '@/utils/budget-warning';

export default function AddPersonalExpense() {
  const store = usePersonalStore();

  return (
    <ExpenseForm
      title="Add Expense"
      submitLabel="Save Expense"
      onSave={async (fields) => {
        const result = await store.addExpense(fields);
        // Not awaited: the form closes while the check runs.
        if (!result.error) {
          warnIfOverBudget(store, fields);
        }
        return result;
      }}
    />
  );
}
