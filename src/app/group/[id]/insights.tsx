import { useLocalSearchParams } from 'expo-router';

import { ModalLoadState } from '@/components/modal-load-state';
import { SpendingInsights } from '@/components/spending-insights';
import { useGroup } from '@/hooks/use-groups';

export default function GroupInsights() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group, error, reload, userId } = useGroup(id);

  if (!group || !userId) {
    return <ModalLoadState title="Insights" error={error} onRetry={reload} backIcon="arrow-back" />;
  }
  return (
    <SpendingInsights
      title={`${group.name} Insights`}
      group={{ id: group.id, members: group.members, userId }}
    />
  );
}
