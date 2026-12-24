import { SplashScreen, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useEffect } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, useColorScheme, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useTheme } from '@/hooks/use-theme';
import { AuthProvider } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, isInitialized, isMovingGuestData } = useAuthContext();
  const theme = useTheme();

  useEffect(() => {
    if (isInitialized) SplashScreen.hide();
  }, [isInitialized]);

  // Keep the splash screen up until we know who is using the app.
  if (!isInitialized) return null;

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Personal tracking works without an account, on data kept on the phone. */}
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
        {/* Groups are shared with other people, so they need an account. */}
        <Stack.Protected guard={!!session} redirectTo="(tabs)">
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
          <Stack.Screen
            name="group/[id]/category/[categoryId]"
            options={{ presentation: 'modal' }}
          />
        </Stack.Protected>
        {/* Opened from Home or Profile. Signing in closes them and returns to the app. */}
        <Stack.Protected guard={!session} redirectTo="(tabs)">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>

      {isMovingGuestData && (
        <View
          style={[StyleSheet.absoluteFill, styles.moving, { backgroundColor: theme.background }]}
        >
          <ActivityIndicator color={theme.primary} size="large" />
          <ThemedText style={styles.movingText}>Adding your expenses to your account…</ThemedText>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  moving: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    padding: 24,
  },
  movingText: {
    textAlign: 'center',
  },
});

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
