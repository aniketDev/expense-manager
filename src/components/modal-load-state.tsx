import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  /** Shows a spinner while this is `null`. */
  error: string | null;
  onRetry: () => void;
  /** Use `arrow-back` on a screen that isn't a modal. */
  backIcon?: 'close' | 'arrow-back';
};

/** Stands in for a screen, usually a modal, whose data is still loading or failed to load. */
export function ModalLoadState({ title, error, onRetry, backIcon = 'close' }: Props) {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title} backIcon={backIcon} />
      <View style={styles.message}>
        {error ? (
          <>
            <ThemedText style={styles.messageText}>{error}</ThemedText>
            <TouchableOpacity onPress={onRetry} accessibilityRole="button">
              <ThemedText style={[styles.retry, { color: theme.secondary }]}>Try again</ThemedText>
            </TouchableOpacity>
          </>
        ) : (
          <ActivityIndicator color={theme.primary} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  messageText: {
    textAlign: 'center',
  },
  retry: {
    fontWeight: '700',
  },
});
