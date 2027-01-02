import { useLocalSearchParams } from 'expo-router';

import { ModalLoadState } from '@/components/modal-load-state';
import { SpendingInsights } from '@/components/spending-insights';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroup } from '@/hooks/use-groups';
import { monthlyBudgets } from '@/utils/group-spending';

export default function GroupInsights() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group, error, reload, userId } = useGroup(id);
  const { categories } = useGroupCategories(id);

  if (!group || !userId) {
    return <ModalLoadState title="Insights" error={error} onRetry={reload} backIcon="back" />;
  }

  const budgets = monthlyBudgets(group, categories);

  return (
    <SpendingInsights
      title={`${group.name} Insights`}
      group={{ id: group.id, members: group.members, userId, budgets }}
    />
  );
}
