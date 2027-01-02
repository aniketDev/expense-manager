import { useQuery, useStatus } from '@powersync/react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { usePersonalSync } from '@/hooks/use-personal-sync';
import { useTheme } from '@/hooks/use-theme';
import { describeSync } from '@/utils/sync-status';

const ICON_SIZE = 22;

/** Whether a signed-in person's own data has reached their account. Keeps itself up to date. */
export function SyncStatus() {
  const theme = useTheme();
  const status = useStatus();
  const { guestDataLeft } = usePersonalSync();
  // PowerSync's own list of changes to send, which signing out checks too.
  const { data } = useQuery<{ count: number }>('SELECT count(*) AS count FROM ps_crud');
  if (!data[0]) return null;

  const { kind, title, detail } = describeSync({
    waiting: data[0].count,
    isConnected: status.connected,
    hasFailed: !!(status.downloadError || status.uploadError),
    hasSynced: !!status.hasSynced,
    hasGuestData: !!guestDataLeft,
  });

  return (
    <View style={styles.row} accessible accessibilityLiveRegion="polite">
      {kind === 'busy' ? (
        <ActivityIndicator size={ICON_SIZE} color={theme.accent} />
      ) : (
        <Icon name={kind === 'saved' ? 'check' : 'offline'} size={ICON_SIZE} color={theme.accent} />
      )}
      <View style={styles.text}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {detail && (
          <ThemedText style={[styles.detail, { color: theme.textSecondary }]}>{detail}</ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 4,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  detail: {
    fontSize: 14,
    lineHeight: 20,
  },
});
