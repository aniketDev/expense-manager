import { useState, type ReactNode } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props<T extends FieldValues> = TextInputProps & {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  icon: IconName;
  /** Leaves the label to screen readers, where the placeholder says enough. */
  isLabelHidden?: boolean;
  /** Shown inside the field, on its right. */
  rightContent?: ReactNode;
};

/** Text input bound to a React Hook Form field, with its label and validation error. */
export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  icon,
  isLabelHidden = false,
  rightContent,
  ...props
}: Props<T>) {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <View style={styles.container}>
          {!isLabelHidden && <ThemedText style={styles.label}>{label}</ThemedText>}
          <View
            style={[
              styles.inputWrapper,
              {
                backgroundColor: theme.backgroundSelected,
                borderColor: error ? theme.error : isFocused ? theme.accent : theme.border,
              },
            ]}
          >
            <Icon name={icon} size={20} color={theme.textSecondary} />
            <TextInput
              {...props}
              ref={field.ref}
              accessibilityLabel={label}
              style={[styles.input, { color: theme.text }]}
              placeholderTextColor={theme.textSecondary}
              value={field.value}
              onChangeText={field.onChange}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                setIsFocused(false);
                field.onBlur();
              }}
            />
            {rightContent}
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
  container: {
    gap: 8,
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
    opacity: 0.9,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingLeft: 16,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    height: '100%',
    paddingLeft: 12,
    paddingRight: 20,
    fontFamily: Fonts.body,
    fontSize: 16,
  },
  error: {
    fontSize: 12,
    marginLeft: 4,
    marginTop: 2,
  },
});
