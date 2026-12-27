import { useLocalSearchParams } from 'expo-router';

import { SpendingInsights } from '@/components/spending-insights';
import { useGroups } from '@/hooks/use-groups';

export default function Insights() {
  // Changes with each "See all" on Home, to start again at the current month.
  const { opened } = useLocalSearchParams<{ opened?: string }>();

  const { groups } = useGroups();

  return (
    <SpendingInsights
      key={opened}
      title="Insights"
      isTab
      totalLabel={groups?.length ? 'Personal spending' : undefined}
    />
  );
}
