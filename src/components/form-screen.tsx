import type { ReactNode } from 'react';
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
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
  children: ReactNode;
};

/** Layout for a modal form: a header, scrolling fields, and a submit button at the bottom. */
export function FormScreen({
  title,
  submitLabel,
  isSubmitting,
  onSubmit,
  onDelete,
  children,
}: Props) {
  const theme = useTheme();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScreenHeader
          title={title}
          backIcon="close"
          rightIcon={onDelete && 'delete'}
          onRightPress={onDelete}
        />

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: theme.primary }]}
            activeOpacity={0.8}
            onPress={onSubmit}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={submitLabel}
          >
            {isSubmitting ? (
              <ActivityIndicator color={theme.onPrimary} />
            ) : (
              <ThemedText style={[styles.submitText, { color: theme.onPrimary }]}>
                {submitLabel}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 28,
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  submitButton: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitText: {
    fontSize: 17,
    fontWeight: '700',
  },
});
