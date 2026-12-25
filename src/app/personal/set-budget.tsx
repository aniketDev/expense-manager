import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from 'react-native';
import { z } from 'zod';

import { FormScreen } from '@/components/form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { amountSchema, formatAmountInput, parseAmount } from '@/utils/amount';
import { toBudgetPeriod } from '@/utils/budget';
import { formatMonth } from '@/utils/date';

const budgetSchema = z.object({ amount: amountSchema });

type Target = { name: string; budget: { id: string; amount: number } | null };

export default function SetBudget() {
  // `category` is a category ID, or "overall".
  const { month, category } = useLocalSearchParams<{ month: string; category: string }>();
  const categoryId = category === 'overall' ? null : category;
  const period = toBudgetPeriod(month);
  const store = usePersonalStore();
  const [target, setTarget] = useState<Target | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [budgetResult, categoryResult] = await Promise.all([
      store.monthBudgets(month),
      categoryId ? store.getCategory(categoryId) : { data: { name: 'Overall' }, error: null },
    ]);

    const loadError = budgetResult.error ?? categoryResult.error;
    if (!loadError && budgetResult.data && categoryResult.data) {
      const budget = budgetResult.data.find((budget) => budget.category_id === categoryId);
      setTarget({ name: categoryResult.data.name, budget: budget ?? null });
    }
    setError(
      loadError?.message ?? (categoryResult.data ? null : 'This category no longer exists.'),
    );
  }, [store, month, categoryId]);

  useLoadOnFocus(load);

  if (!/^\d{4}-\d{2}-01$/.test(month ?? '') || period.month < 1 || period.month > 12) {
    return <ModalLoadState title="Budget" error="This month is not valid." onRetry={load} />;
  }
  if (!target) return <ModalLoadState title="Budget" error={error} onRetry={load} />;
  return <BudgetForm month={month} categoryId={categoryId} target={target} />;
}

function BudgetForm({
  month,
  categoryId,
  target: { name, budget },
}: {
  month: string;
  categoryId: string | null;
  target: Target;
}) {
  const router = useRouter();
  const store = usePersonalStore();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: { amount: budget ? formatAmountInput(budget.amount) : '' },
  });

  const onSubmit = handleSubmit(async ({ amount }) => {
    const { error } = await store.setBudget(month, categoryId, parseAmount(amount));
    if (error) {
      Alert.alert('Could not save budget', error.message);
      return;
    }
    router.back();
  });

  async function removeBudget() {
    const { error } = await store.deleteBudget(budget!.id);
    if (error) {
      Alert.alert('Could not remove budget', error.message);
      return;
    }
    router.back();
  }

  function confirmRemove() {
    Alert.alert('Remove this budget?', `Only ${formatMonth(month)} is affected.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: removeBudget },
    ]);
  }

  return (
    <FormScreen
      title={categoryId ? `${name} Budget` : 'Overall Budget'}
      submitLabel="Save Budget"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={budget ? confirmRemove : undefined}
    >
      <ThemedText>
        {categoryId
          ? `How much do you want to spend on ${name} in ${formatMonth(month)}?`
          : `How much do you want to spend in total in ${formatMonth(month)}?`}
      </ThemedText>
      <FormInput
        control={control}
        name="amount"
        label="Monthly limit (₹)"
        icon="savings"
        placeholder="e.g. 5000"
        keyboardType="decimal-pad"
        maxLength={13}
        autoFocus={!budget}
      />
    </FormScreen>
  );
}
