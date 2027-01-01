import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { z } from 'zod';

import { CategoryIcon } from '@/components/category-icon';
import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { CATEGORY_ICON_GROUPS, CATEGORY_ICONS } from '@/constants/category-icons';
import type { Category } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, formatAmountInput, parseAmount } from '@/utils/amount';
import { showDialog } from '@/utils/dialog';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(40, 'Keep it under 40 characters'),
  icon: z.string(),
  budget: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || amountSchema.safeParse(value).success,
      'Enter an amount, such as 5000, or leave it empty',
    ),
});

export type CategoryFields = Omit<z.infer<typeof categorySchema>, 'budget'> & { color: string };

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

    // An icon this version doesn't know keeps its category's colour.
    const color = CATEGORY_ICONS[fields.icon]?.color ?? category!.color;
    const { error } = await onSave({ ...fields, color }, budget ? parseAmount(budget) : null);
    if (error?.code === UNIQUE_VIOLATION) return showNameTaken();
    if (error) {
      showDialog('Could not save category', error.message);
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
      deleteLabel="Delete category"
    >
      <FormInput
        control={control}
        name="name"
        label="Name"
        icon="label"
        placeholder="e.g. Pets"
        autoCapitalize="words"
      />

      {budgetLabel && (
        <FormInput
          control={control}
          name="budget"
          label={budgetLabel}
          icon="wallet"
          placeholder="e.g. 5000"
          keyboardType="decimal-pad"
        />
      )}

      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <View style={styles.groups} accessibilityRole="radiogroup" accessibilityLabel="Icon">
            {CATEGORY_ICON_GROUPS.map(({ title: group, icons }) => (
              <View key={group} style={styles.section}>
                <ThemedText
                  style={[styles.label, { color: theme.textSecondary }]}
                  accessibilityRole="header"
                >
                  {group}
                </ThemedText>
                <View style={styles.options}>
                  {icons.map((name) => {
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
                            borderColor: isSelected ? theme.accent : 'transparent',
                          },
                        ]}
                        onPress={() => field.onChange(name)}
                        accessibilityRole="radio"
                        accessibilityLabel={CATEGORY_ICONS[name].label}
                        accessibilityState={{ checked: isSelected }}
                      >
                        <CategoryIcon name={name} size={34} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: 18,
  },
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
  icon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
