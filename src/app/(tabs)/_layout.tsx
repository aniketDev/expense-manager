import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'fade' }}
    >
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="expenses" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="groups" />
    </Tabs>
  );
}
