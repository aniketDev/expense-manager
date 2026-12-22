import { useLocalSearchParams } from 'expo-router';

import { ModalLoadState } from '@/components/modal-load-state';
import { SpendingInsights } from '@/components/spending-insights';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroup } from '@/hooks/use-groups';

export default function GroupInsights() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group, error, reload, userId } = useGroup(id);
  const { categories } = useGroupCategories(id);

  if (!group || !userId) {
    return <ModalLoadState title="Insights" error={error} onRetry={reload} backIcon="arrow-back" />;
  }

  // Budgets for a whole trip, rather than each month, don't compare with a month's spending.
  const budgets =
    group.budget_period === 'monthly'
      ? {
          overall: group.budget_amount,
          byCategory: new Map(
            (categories ?? []).flatMap(({ id, budget_amount }) =>
              budget_amount ? [[id, budget_amount] as const] : [],
            ),
          ),
        }
      : undefined;

  return (
    <SpendingInsights
      title={`${group.name} Insights`}
      group={{ id: group.id, members: group.members, userId }}
      budgets={budgets}
    />
  );
}
