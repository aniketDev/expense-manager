import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useIsOffline } from '@/hooks/use-is-offline';
import { useTheme } from '@/hooks/use-theme';

/**
 * A small notice while a signed-in user has no connection.
 * Guests never see it: everything they do is kept on the phone. Signed-in users' personal changes
 * are saved on the phone and sync later, but groups need a connection.
 */
export function OfflineNotice() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const isOffline = useIsOffline();
  if (!session || !isOffline) return null;

  return (
    <View
      style={[styles.wrap, { bottom: insets.bottom + 108 }]}
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <View style={[styles.pill, { backgroundColor: theme.inverseSurface }]}>
        <MaterialIcons name="cloud-off" size={18} color={theme.inverseOnSurface} />
        <ThemedText style={[styles.text, { color: theme.inverseOnSurface }]}>
          You are offline. Your expenses will sync when you reconnect; groups need a connection.
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  text: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
