import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RaisedButton } from '@/components/ui/RaisedButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
  /** What screen readers call the delete button. */
  deleteLabel?: string;
  children: ReactNode;
};

/** Layout for a modal form: a header, scrolling fields, and a submit button at the bottom. */
export function FormScreen({
  title,
  submitLabel,
  isSubmitting,
  onSubmit,
  onDelete,
  deleteLabel = 'Delete',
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
          rightLabel={deleteLabel}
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
          <RaisedButton label={submitLabel} onPress={onSubmit} isBusy={isSubmitting} />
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
});
