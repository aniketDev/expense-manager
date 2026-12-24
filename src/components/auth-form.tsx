import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { Link, useRouter, type Href } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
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
  icon,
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

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      {/* Signing in is optional, so the app is always one tap away. */}
      <TouchableOpacity
        style={styles.close}
        onPress={() => router.dismissTo('/')}
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={12}
      >
        <MaterialIcons name="close" size={26} color={theme.text} />
      </TouchableOpacity>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: theme.primary + '1A' }]}>
              <MaterialIcons name={icon} size={40} color={theme.primary} />
            </View>
            <ThemedText style={styles.title}>{title}</ThemedText>
            <ThemedText style={styles.subtitle}>{subtitle}</ThemedText>
          </View>

          <View style={styles.form}>
            {children}

            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: theme.primary, shadowColor: theme.primary },
              ]}
              onPress={onSubmit}
              disabled={isSubmitting}
              accessibilityRole="button"
            >
              {isSubmitting ? (
                <ActivityIndicator color={theme.onPrimary} />
              ) : (
                <ThemedText style={[styles.submitText, { color: theme.onPrimary }]}>
                  {submitLabel}
                </ThemedText>
              )}
            </TouchableOpacity>

            <Link href={switchHref} dismissTo style={styles.switchLink}>
              <ThemedText style={styles.switchText}>
                {switchPrompt}{' '}
                <ThemedText style={[styles.switchLabel, { color: theme.primary }]}>
                  {switchLabel}
                </ThemedText>
              </ThemedText>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingHorizontal: 24,
  },
  close: {
    alignSelf: 'flex-start',
    marginTop: 8,
    padding: 4,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 24,
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: 'bold',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  subtitle: {
    opacity: 0.6,
    textAlign: 'center',
  },
  form: {
    gap: 20,
  },
  submitButton: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  submitText: {
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  switchLink: {
    alignSelf: 'center',
    marginTop: 4,
  },
  switchText: {
    fontSize: 14,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
