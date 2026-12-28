import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  placeholder: string;
};

/** An expense's optional short note, on one line. */
export function NoteInput<T extends FieldValues>({ control, name, placeholder }: Props<T>) {
  const theme = useTheme();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <View>
          <View
            style={[
              styles.row,
              { borderBottomColor: error ? theme.error : theme.surfaceContainerHigh },
            ]}
          >
            <ThemedText style={{ color: theme.textSecondary }}>Note</ThemedText>
            <TextInput
              ref={field.ref}
              style={[styles.input, { color: theme.text }]}
              accessibilityLabel="Note, optional"
              placeholder={placeholder}
              placeholderTextColor={theme.textMuted}
              maxLength={100}
              returnKeyType="done"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          </View>
          {error && (
            <ThemedText style={[styles.error, { color: theme.error }]}>{error.message}</ThemedText>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    height: 50,
    fontFamily: Fonts.body,
    fontSize: 17,
    textAlign: 'right',
  },
  error: {
    marginTop: 4,
    fontSize: 13,
  },
});
