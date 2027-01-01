import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { AmountFormScreen } from '@/components/amount-form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, formatAmountInput, parseAmount } from '@/utils/amount';
import { toBudgetPeriod } from '@/utils/budget';
import { formatMonth } from '@/utils/date';
import { showDialog } from '@/utils/dialog';

const budgetSchema = z.object({ amount: amountSchema });

type Target = { name: string; icon?: string; budget: { id: string; amount: number } | null };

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
      categoryId
        ? store.getCategory(categoryId)
        : { data: { name: 'Overall budget', icon: undefined }, error: null },
    ]);

    const loadError = budgetResult.error ?? categoryResult.error;
    if (!loadError && budgetResult.data && categoryResult.data) {
      const budget = budgetResult.data.find((budget) => budget.category_id === categoryId);
      const { name, icon } = categoryResult.data;
      setTarget({ name, icon, budget: budget ?? null });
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
  target: { name, icon, budget },
}: {
  month: string;
  categoryId: string | null;
  target: Target;
}) {
  const theme = useTheme();
  const router = useRouter();
  const store = usePersonalStore();
  const {
    setValue,
    handleSubmit,
    formState: { isSubmitting, isSubmitted, errors },
  } = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: { amount: budget ? formatAmountInput(budget.amount) : '' },
  });

  const onSubmit = handleSubmit(async ({ amount }) => {
    const { error } = await store.setBudget(month, categoryId, parseAmount(amount));
    if (error) {
      showDialog('Could not save budget', error.message);
      return;
    }
    router.back();
  });

  async function removeBudget() {
    const { error } = await store.deleteBudget(budget!.id);
    if (error) {
      showDialog('Could not remove budget', error.message);
      return;
    }
    router.back();
  }

  function confirmRemove() {
    showDialog('Remove this budget?', `Only ${formatMonth(month)} is affected.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: removeBudget },
    ]);
  }

  return (
    <AmountFormScreen
      title={budget ? 'Edit budget' : 'New budget'}
      initialAmount={budget ? formatAmountInput(budget.amount) : ''}
      onAmountChange={(amount) => setValue('amount', amount, { shouldValidate: isSubmitted })}
      amountError={errors.amount?.message}
      categoryIcon={icon}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={budget ? confirmRemove : undefined}
      deleteLabel="Remove budget"
    >
      <View style={styles.text}>
        <ThemedText style={styles.name}>{name}</ThemedText>
        <ThemedText style={{ color: theme.textSecondary }}>
          {categoryId
            ? `The most you want to spend on this in ${formatMonth(month)}.`
            : `The most you want to spend in total in ${formatMonth(month)}.`}
        </ThemedText>
      </View>
    </AmountFormScreen>
  );
}

const styles = StyleSheet.create({
  text: {
    paddingTop: 8,
    gap: 4,
  },
  name: {
    fontFamily: Fonts.heading,
    fontSize: 21,
    lineHeight: 30,
    fontWeight: '600',
  },
});
