import { SplashScreen, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useEffect } from 'react';
import { StatusBar, useColorScheme } from 'react-native';

import { useAuthContext } from '@/hooks/use-auth-context';
import { AuthProvider } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, isInitialized } = useAuthContext();

  useEffect(() => {
    if (isInitialized) SplashScreen.hide();
  }, [isInitialized]);

  // Keep the splash screen up until we know which side of the auth guard to show.
  if (!isInitialized) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!session} redirectTo="(auth)">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="personal/index" />
        <Stack.Screen name="personal/search" />
        <Stack.Screen name="personal/add-expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/expense/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/categories" />
        <Stack.Screen name="personal/budgets" />
        <Stack.Screen name="personal/insights" />
        <Stack.Screen name="personal/set-budget" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/add-category" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/category/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="create-group" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/index" />
        <Stack.Screen name="group/[id]/members" />
        <Stack.Screen name="group/[id]/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/member" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/add-expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/expense/[expenseId]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/categories" />
        <Stack.Screen name="group/[id]/insights" />
        <Stack.Screen name="group/[id]/settle" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/add-category" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group/[id]/category/[categoryId]" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!session} redirectTo="(tabs)">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'} />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
