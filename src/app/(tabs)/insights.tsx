import { useLocalSearchParams } from 'expo-router';

import { ALL, PlaceSwitcher } from '@/components/place-switcher';
import { SpendingInsights } from '@/components/spending-insights';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { usePlace } from '@/hooks/use-place';
import { monthlyBudgets } from '@/utils/group-spending';

export default function Insights() {
  // Changes with each "See all" on Home, to start again at the current month.
  const { opened } = useLocalSearchParams<{ opened?: string }>();

  return <TabInsights key={opened} />;
}

function TabInsights() {
  const { session } = useAuthContext();
  const { place, setPlace, group, groups } = usePlace();
  // For the budgets, which are found by category: the last group's do no harm while these load.
  const { categories } = useGroupCategories(group?.id ?? null);
  const userId = session?.user.id;

  return (
    <SpendingInsights
      title="Insights"
      isTab
      totalLabel={
        place === ALL
          ? 'All your spending'
          : group
            ? 'Group spending'
            : groups.length > 0
              ? 'Personal spending'
              : undefined
      }
      group={
        group && userId
          ? {
              id: group.id,
              members: group.members,
              userId,
              budgets: monthlyBudgets(group, categories),
            }
          : undefined
      }
      isAll={place === ALL}
      header={
        groups.length > 0 && <PlaceSwitcher groups={groups} value={place} onChange={setPlace} />
      }
      onOpenPlace={setPlace}
    />
  );
}
