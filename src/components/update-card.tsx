import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconBadge } from '@/components/ui/IconBadge';
import { useTheme } from '@/hooks/use-theme';
import { checkForUpdate, Updates } from '@/utils/app-updates';
import { showDialog } from '@/utils/dialog';

/** On Home: says that an update has been downloaded, and restarts the app to use it. */
export function UpdateCard() {
  // Never changes while the app runs, so the hooks below are always or never used.
  return Updates?.isEnabled ? <Card updates={Updates} /> : null;
}

function Card({ updates }: { updates: NonNullable<typeof Updates> }) {
  const theme = useTheme();
  const { isUpdatePending } = updates.useUpdates();
  const [isRestarting, setIsRestarting] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkForUpdate();
    });
    return () => subscription.remove();
  }, []);

  if (!isUpdatePending) return null;

  async function restart() {
    setIsRestarting(true);
    try {
      await updates.reloadAsync({
        reloadScreenOptions: {
          backgroundColor: theme.background,
          spinner: { enabled: true, color: theme.accent },
        },
      });
    } catch {
      setIsRestarting(false);
      showDialog('Could not restart', 'Close the app fully and open it again to get the update.');
    }
  }

  return (
    <View
      style={[styles.card, { borderColor: theme.border, backgroundColor: theme.backgroundCard }]}
      accessibilityLiveRegion="polite"
    >
      <IconBadge icon="refresh" />
      <View style={styles.text}>
        <ThemedText style={styles.title}>New update ready</ThemedText>
        <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
          Restart the app to get it.
        </ThemedText>
      </View>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.secondaryContainer }]}
        onPress={restart}
        disabled={isRestarting}
        accessibilityRole="button"
        accessibilityLabel="Restart the app"
        accessibilityState={{ busy: isRestarting }}
      >
        {isRestarting ? (
          <ActivityIndicator color={theme.onSecondaryContainer} />
        ) : (
          <ThemedText style={[styles.buttonLabel, { color: theme.onSecondaryContainer }]}>
            Restart
          </ThemedText>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 20,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  description: {
    marginTop: 2,
    fontSize: 15,
    lineHeight: 20,
  },
  button: {
    minWidth: 84,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
});
