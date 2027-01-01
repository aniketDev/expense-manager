import { Stack } from 'expo-router';

import { screenBoundary } from '@/components/screen-boundary';

export default function HomeLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }} screenLayout={screenBoundary}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
