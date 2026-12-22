import { zodResolver } from '@hookform/resolvers/zod';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { z } from 'zod';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { CATEGORY_COLORS } from '@/constants/category-colors';
import { CATEGORY_ICONS } from '@/constants/category-icons';
import type { Category } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, formatAmountInput, parseAmount } from '@/utils/amount';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(40, 'Keep it under 40 characters'),
  icon: z.string(),
  color: z.string(),
  budget: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || amountSchema.safeParse(value).success,
      'Enter an amount, such as 5000, or leave it empty',
    ),
});

export type CategoryFields = Omit<z.infer<typeof categorySchema>, 'budget'>;

const UNIQUE_VIOLATION = '23505';

type Props = {
  title: string;
  submitLabel: string;
  /** The category being edited. Only read on the first render. */
  category?: Category & { budget_amount?: number | null };
  /** The list the category belongs to, to catch a name that is already taken. */
  otherCategories: Pick<Category, 'id' | 'name'>[] | null;
  /** Shows an optional budget field with this label, and passes its amount to `onSave`. */
  budgetLabel?: string;
  onSave: (
    fields: CategoryFields,
    budget: number | null,
  ) => PromiseLike<{ error: { message: string; code: string } | null }>;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
};

/** Full-screen form for adding or editing a category. Closes itself after saving. */
export function CategoryForm({
  title,
  submitLabel,
  category,
  otherCategories,
  budgetLabel,
  onSave,
  onDelete,
}: Props) {
  const theme = useTheme();
  const router = useRouter();
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      icon: category?.icon ?? Object.keys(CATEGORY_ICONS)[0],
      color: category?.color ?? CATEGORY_COLORS[0].color,
      budget: category?.budget_amount ? formatAmountInput(category.budget_amount) : '',
    },
  });

  const onSubmit = handleSubmit(async ({ budget, ...fields }) => {
    const showNameTaken = () =>
      setError('name', { message: 'You already have a category with this name' });

    // The database treats "Food" and "food" as different names.
    const isTaken = otherCategories?.some(
      ({ id, name }) => id !== category?.id && name.toLowerCase() === fields.name.toLowerCase(),
    );
    if (isTaken) return showNameTaken();

    const { error } = await onSave(fields, budget ? parseAmount(budget) : null);
    if (error?.code === UNIQUE_VIOLATION) return showNameTaken();
    if (error) {
      Alert.alert('Could not save category', error.message);
      return;
    }
    router.back();
  });

  return (
    <FormScreen
      title={title}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={onDelete}
    >
      <FormInput
        control={control}
        name="name"
        label="Name"
        icon="label-outline"
        placeholder="e.g. Pets"
        autoCapitalize="words"
      />

      {budgetLabel && (
        <FormInput
          control={control}
          name="budget"
          label={budgetLabel}
          icon="account-balance-wallet"
          placeholder="e.g. 5000"
          keyboardType="decimal-pad"
        />
      )}

      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <View style={styles.section}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Colour</ThemedText>
            <View style={styles.options} accessibilityRole="radiogroup">
              {CATEGORY_COLORS.map(({ color, label }) => {
                const isSelected = color === field.value;
                return (
                  <TouchableOpacity
                    key={color}
                    style={[styles.ring, { borderColor: isSelected ? theme.text : 'transparent' }]}
                    onPress={() => field.onChange(color)}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View style={[styles.swatch, { backgroundColor: color }]} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      />

      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <View style={styles.section}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Icon</ThemedText>
            <View style={styles.options} accessibilityRole="radiogroup">
              {Object.entries(CATEGORY_ICONS).map(([name, { icon, label }]) => {
                const isSelected = name === field.value;
                return (
                  <TouchableOpacity
                    key={name}
                    style={[
                      styles.icon,
                      {
                        backgroundColor: isSelected
                          ? theme.backgroundSelected
                          : theme.backgroundCard,
                        borderColor: isSelected ? theme.text : theme.border,
                      },
                    ]}
                    onPress={() => field.onChange(name)}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: isSelected }}
                  >
                    <MaterialIcons name={icon} size={24} color={theme.text} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  ring: {
    padding: 3,
    borderRadius: 24,
    borderWidth: 2,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
