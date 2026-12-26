import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryPicker } from '@/components/category-picker';
import { ThemedText } from '@/components/themed-text';
import type { Category } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  /** `null` until they load. */
  categories: Category[] | null;
  loadError: string | null;
  onRetry: () => void;
  onAdd: () => void;
};

/** An expense form's category, with loading and error states. */
export function CategoryField<T extends FieldValues>({
  control,
  name,
  categories,
  loadError,
  onRetry,
  onAdd,
}: Props<T>) {
  const theme = useTheme();
  const errorStyle = [styles.error, { color: theme.error }];

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <View>
          {error && (
            <ThemedText style={errorStyle} accessibilityRole="alert">
              {error.message}
            </ThemedText>
          )}
          {categories ? (
            <CategoryPicker
              categories={categories}
              value={field.value}
              onChange={field.onChange}
              onAdd={onAdd}
              isScrolling
            />
          ) : loadError ? (
            <TouchableOpacity onPress={onRetry} accessibilityRole="button">
              <ThemedText style={errorStyle}>
                Could not load categories. Tap to try again.
              </ThemedText>
            </TouchableOpacity>
          ) : (
            <ActivityIndicator color={theme.accent} />
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  error: {
    marginBottom: 6,
    fontSize: 14,
    fontWeight: '600',
  },
});
