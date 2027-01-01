import {
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BirdScene } from '@/components/bird-scene';
import { ThemedText } from '@/components/themed-text';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** What stopped working, such as "This page". */
  subject: string;
  onRetry: () => void;
  /** Left out where Home itself is broken. */
  onGoHome?: () => void;
};

/** Shown in place of something that broke. Keep it simple, as it must not break too. */
export function ErrorScreen({ subject, onRetry, onGoHome }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      {/* The root layout sets this, but it may be what broke. */}
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.picture, { backgroundColor: theme.hero }]}>
        <BirdScene scene="broken" width={240} />
      </View>
      <ThemedText style={styles.title} accessibilityRole="header">
        Something went wrong
      </ThemedText>
      <ThemedText style={[styles.text, { color: theme.textSecondary }]}>
        {subject} stopped working. The expenses you saved are still there.
      </ThemedText>
      <RaisedButton label="Try again" onPress={onRetry} />
      {onGoHome && (
        <TouchableOpacity style={styles.home} onPress={onGoHome} accessibilityRole="button">
          <ThemedText style={[styles.homeLabel, { color: theme.accent }]}>Go to Home</ThemedText>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 448,
    alignSelf: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  picture: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 24,
    borderRadius: 26,
  },
  title: {
    marginTop: 16,
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 38,
    fontWeight: '700',
    textAlign: 'center',
  },
  text: {
    marginBottom: 16,
    textAlign: 'center',
  },
  home: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
