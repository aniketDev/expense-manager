import { useLocalSearchParams } from 'expo-router';

import { SpendingInsights } from '@/components/spending-insights';

export default function Insights() {
  // Changes with each "See all" on Home, to start again at the current month.
  const { opened } = useLocalSearchParams<{ opened?: string }>();

  return <SpendingInsights key={opened} title="Insights" isTab />;
}
