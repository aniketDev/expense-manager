import { Tabs } from 'expo-router/js-tabs';

import { screenBoundary } from '@/components/screen-boundary';
import { TabBar } from '@/components/tab-bar';
import { useToday } from '@/hooks/use-today';

export default function TabsLayout() {
  // The React Compiler keeps what a screen worked out from the date, so a new day starts the tabs
  // again: they would otherwise show yesterday, or last month, until the app is closed.
  const today = useToday();

  return (
    <Tabs
      key={today}
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'fade' }}
      screenLayout={screenBoundary}
    >
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="expenses" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="groups" />
    </Tabs>
  );
}
