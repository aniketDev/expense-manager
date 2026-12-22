import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { CategoryForm } from '@/components/category-form';
import { CategoryPicker } from '@/components/category-picker';
import { FormScreen } from '@/components/form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { useCategories, type Category } from '@/hooks/use-categories';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { supabase } from '@/utils/supabase';

const FOREIGN_KEY_VIOLATION = '23503';

const formatCount = (count: number) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;

/** Returns whether it worked, after telling the user if it did not. */
async function deleteCategory(id: string) {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) {
    Alert.alert(
      'Could not delete category',
      error.code === FOREIGN_KEY_VIOLATION
        ? 'An expense was just added to it. Please try again.'
        : error.message,
    );
  }
  return !error;
}

export default function EditCategory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [category, setCategory] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { categories } = useCategories();
  // Set once the user asks to delete a category that still has expenses.
  const [expensesToMove, setExpensesToMove] = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, icon, color')
      .eq('id', id)
      .maybeSingle();

    if (data) setCategory(data);
    setError(error?.message ?? (data ? null : 'This category no longer exists.'));
  }, [id]);

  useLoadOnFocus(load);

  async function handleDelete() {
    const { count, error } = await supabase
      .from('expenses')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if (error || count === null) {
      Alert.alert('Could not delete category', error?.message || 'Please try again.');
      return;
    }
    if (count > 0) {
      setExpensesToMove(count);
      return;
    }
    Alert.alert('Delete this category?', 'Its budgets are deleted too. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (await deleteCategory(id)) router.back();
        },
      },
    ]);
  }

  if (!category) return <ModalLoadState title="Edit Category" error={error} onRetry={load} />;

  if (expensesToMove !== null) {
    return <MoveExpenses category={category} count={expensesToMove} />;
  }

  return (
    <CategoryForm
      title="Edit Category"
      submitLabel="Save Changes"
      category={category}
      otherCategories={categories}
      // `single()` reports an error if the category was deleted in the meantime.
      onSave={(fields) =>
        supabase.from('categories').update(fields).eq('id', id).select('id').single()
      }
      onDelete={handleDelete}
    />
  );
}

/** Picks a new category for the expenses, then moves them and deletes the old one. */
function MoveExpenses({ category, count }: { category: Category; count: number }) {
  const router = useRouter();
  const { categories, error: categoriesError, reload } = useCategories();
  const [targetId, setTargetId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!categories) {
    return <ModalLoadState title="Delete Category" error={categoriesError} onRetry={reload} />;
  }
  const targets = categories.filter(({ id }) => id !== category.id);

  async function handleSubmit() {
    if (!targetId) {
      Alert.alert('Choose a category', `Pick where to move ${formatCount(count)}.`);
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase
      .from('expenses')
      .update({ category_id: targetId })
      .eq('category_id', category.id);
    if (error) Alert.alert('Could not move expenses', error.message);

    const isDeleted = !error && (await deleteCategory(category.id));
    setIsSubmitting(false);
    if (isDeleted) router.back();
  }

  return (
    <FormScreen
      title="Delete Category"
      submitLabel="Move and Delete"
      isSubmitting={isSubmitting}
      onSubmit={handleSubmit}
    >
      <ThemedText>
        {targets.length > 0
          ? `"${category.name}" has ${formatCount(count)}. Choose where to move them. The category and its budgets are then deleted, which cannot be undone.`
          : `"${category.name}" has ${formatCount(count)} and is your only category. Add another one to move them to first.`}
      </ThemedText>
      <CategoryPicker categories={targets} value={targetId} onChange={setTargetId} />
    </FormScreen>
  );
}
