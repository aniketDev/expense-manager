import { Stack } from 'expo-router';

import { screenBoundary } from '@/components/screen-boundary';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }} screenLayout={screenBoundary}>
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="confirm-email" />
    </Stack>
  );
}
