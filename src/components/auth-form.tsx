import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { Link, useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BirdScene, type Scene } from '@/components/bird-scene';
import { ThemedText } from '@/components/themed-text';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { WaveEdge } from '@/components/ui/WaveEdge';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  scene: Scene;
  title: string;
  subtitle: string;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  switchPrompt: string;
  switchLabel: string;
  switchHref: Href;
  children: ReactNode;
};

/** Shared layout for the signed-out screens. */
export function AuthForm({
  scene,
  title,
  subtitle,
  submitLabel,
  isSubmitting,
  onSubmit,
  switchPrompt,
  switchLabel,
  switchHref,
  children,
}: Props) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.background }]}
      behavior="padding"
    >
      {/* The band is pale in both modes, so the status bar needs dark icons. */}
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={[styles.band, { paddingTop: insets.top + 24, backgroundColor: theme.hero }]}>
          <WaveEdge />
          <Animated.View entering={FadeInDown.duration(300)}>
            <BirdScene scene={scene} width={Math.min(210, height * 0.23)} />
          </Animated.View>
          {/* Signing in is optional, so the app is always one tap away. */}
          <TouchableOpacity
            style={[styles.close, { top: insets.top + 6 }]}
            onPress={() => router.dismissTo('/')}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <MaterialIcons name="close" size={26} color={theme.onHero} />
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <View>
            <ThemedText style={styles.title} accessibilityRole="header">
              {title}
            </ThemedText>
            <ThemedText style={{ color: theme.textSecondary }}>{subtitle}</ThemedText>
          </View>

          {children}

          <View style={styles.submit}>
            <RaisedButton label={submitLabel} onPress={onSubmit} isBusy={isSubmitting} />
          </View>

          <Link href={switchHref} dismissTo style={styles.switchLink}>
            <ThemedText style={styles.switchText}>
              {switchPrompt}{' '}
              <ThemedText style={[styles.switchText, styles.switchLabel, { color: theme.accent }]}>
                {switchLabel}
              </ThemedText>
            </ThemedText>
          </Link>
        </View>
      </ScrollView>
      {/* Keeps the form from scrolling under the clock. */}
      <View style={[styles.statusBar, { height: insets.top, backgroundColor: theme.hero }]} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  band: {
    alignItems: 'center',
    paddingBottom: 36,
  },
  statusBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  close: {
    position: 'absolute',
    left: 12,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    width: '100%',
    maxWidth: 448,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 4,
    gap: 18,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 32,
    lineHeight: 44,
    fontWeight: '700',
  },
  submit: {
    marginTop: 4,
  },
  switchLink: {
    alignSelf: 'center',
    paddingVertical: 12,
  },
  switchText: {
    fontSize: 15,
  },
  switchLabel: {
    fontWeight: '700',
  },
});
