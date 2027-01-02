import { SplashScreen, Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, useColorScheme, View } from 'react-native';

import { DialogHost } from '@/components/dialog-host';
import { ErrorScreen } from '@/components/error-screen';
import { OfflineNotice } from '@/components/offline-notice';
import { screenBoundary } from '@/components/screen-boundary';
import { ThemedText } from '@/components/themed-text';
import { Welcome } from '@/components/welcome';
import { useAppearance } from '@/hooks/use-appearance';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useNotificationLinks } from '@/hooks/use-notification-links';
import { usePersonalSync } from '@/hooks/use-personal-sync';
import { usePushToken } from '@/hooks/use-push-token';
import { useTheme } from '@/hooks/use-theme';
import { useWelcome } from '@/hooks/use-welcome';
import { AuthProvider } from '@/providers/auth-provider';
import { BankMessagesProvider } from '@/providers/bank-messages-provider';
import { PowerSyncProvider } from '@/providers/powersync-provider';

SplashScreen.preventAutoHideAsync();

/** Expo Router shows this if something outside the screens breaks. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <ErrorScreen subject="SpendNest" onRetry={retry} />;
}

/** Mounted only once the screens are, so that there is something to open. */
function NotificationLinks() {
  useNotificationLinks();
  usePushToken();
  return null;
}

function RootNavigator() {
  const { session, isInitialized } = useAuthContext();
  const { isMovingGuestData } = usePersonalSync();
  const theme = useTheme();
  const router = useRouter();
  const { appearance } = useAppearance();
  const welcome = useWelcome(!!session, isInitialized);
  // Set when the person leaves the welcome screens by choosing to sign in.
  const openSignIn = useRef(false);
  const isReady = isInitialized && welcome.shouldShow !== null && appearance !== null;

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  useEffect(() => {
    if (!openSignIn.current || welcome.shouldShow) return;
    openSignIn.current = false;
    // Once the app's screens are in place behind it.
    setTimeout(() => router.push('/login'), 0);
  }, [welcome.shouldShow, router]);

  // Keep the splash screen up until we know who is using the app.
  if (!isReady) return null;

  if (welcome.shouldShow) {
    return (
      <Welcome
        onDone={(signIn) => {
          openSignIn.current = signIn;
          welcome.finish();
        }}
      />
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} screenLayout={screenBoundary}>
        {/* Personal tracking works without an account, on data kept on the phone. */}
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="bank-messages" />
        <Stack.Screen name="review-payments" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/search" />
        <Stack.Screen name="personal/add-expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/expense/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/upcoming" />
        <Stack.Screen name="personal/add-planned" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/planned/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/pay-planned" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/categories" />
        <Stack.Screen name="personal/category-expenses" />
        <Stack.Screen name="personal/merchant-expenses" />
        <Stack.Screen name="personal/budgets" />
        <Stack.Screen name="personal/set-budget" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/add-category" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personal/category/[id]" options={{ presentation: 'modal' }} />
        {/* Groups are shared with other people, so they need an account. So does deleting one. */}
        <Stack.Protected guard={!!session} redirectTo="(tabs)">
          <Stack.Screen name="delete-account" />
          <Stack.Screen name="reset-password" />
          <Stack.Screen name="create-group" options={{ presentation: 'modal' }} />
          <Stack.Screen name="group/[id]/index" />
          <Stack.Screen name="group/[id]/members" />
          <Stack.Screen name="group/[id]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="group/[id]/member" options={{ presentation: 'modal' }} />
          <Stack.Screen name="group/[id]/add-expense" options={{ presentation: 'modal' }} />
          <Stack.Screen name="group/[id]/expense/[expenseId]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="group/[id]/categories" />
          <Stack.Screen name="group/[id]/insights" />
          <Stack.Screen name="group/[id]/category-expenses" />
          <Stack.Screen name="group/[id]/merchant-expenses" />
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

      <OfflineNotice />
      <NotificationLinks />

      {isMovingGuestData && (
        <View
          style={[StyleSheet.absoluteFill, styles.moving, { backgroundColor: theme.background }]}
        >
          <ActivityIndicator color={theme.accent} size="large" />
          <ThemedText style={styles.movingText}>Getting your account ready…</ThemedText>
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
        <PowerSyncProvider>
          <BankMessagesProvider>
            <RootNavigator />
          </BankMessagesProvider>
        </PowerSyncProvider>
      </AuthProvider>
      <DialogHost />
    </ThemeProvider>
  );
}
