import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { CategoryForm } from '@/components/category-form';
import { CategoryPicker } from '@/components/category-picker';
import { FormScreen } from '@/components/form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { FOREIGN_KEY_VIOLATION, type PersonalStore } from '@/data/personal/types';
import { useCategories, type Category } from '@/hooks/use-categories';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { showDialog } from '@/utils/dialog';

const formatCount = (count: number) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;

/** Returns whether it worked, after telling the user if it did not. */
async function deleteCategory(store: PersonalStore, id: string) {
  const { error } = await store.deleteCategory(id);
  if (error) {
    showDialog(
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
  const store = usePersonalStore();
  const [category, setCategory] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { categories } = useCategories();
  // Set once the user asks to delete a category that still has expenses.
  const [expensesToMove, setExpensesToMove] = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await store.getCategory(id);

    if (data) setCategory(data);
    setError(error?.message ?? (data ? null : 'This category no longer exists.'));
  }, [store, id]);

  useLoadOnFocus(load);

  async function handleDelete() {
    const { data: count, error } = await store.countExpenses(id);

    if (error) {
      showDialog('Could not delete category', error.message);
      return;
    }
    if (count > 0) {
      setExpensesToMove(count);
      return;
    }
    showDialog('Delete this category?', 'Its budgets are deleted too. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (await deleteCategory(store, id)) router.back();
        },
      },
    ]);
  }

  if (!category) return <ModalLoadState title="Edit category" error={error} onRetry={load} />;

  if (expensesToMove !== null) {
    return <MoveExpenses category={category} count={expensesToMove} />;
  }

  return (
    <CategoryForm
      title="Edit category"
      submitLabel="Save changes"
      category={category}
      otherCategories={categories}
      onSave={(fields) => store.updateCategory(id, fields)}
      onDelete={handleDelete}
    />
  );
}

/** Picks a new category for the expenses, then moves them and deletes the old one. */
function MoveExpenses({ category, count }: { category: Category; count: number }) {
  const router = useRouter();
  const store = usePersonalStore();
  const { categories, error: categoriesError, reload } = useCategories();
  const [targetId, setTargetId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!categories) {
    return <ModalLoadState title="Delete category" error={categoriesError} onRetry={reload} />;
  }
  const targets = categories.filter(({ id }) => id !== category.id);

  async function handleSubmit() {
    if (!targetId) {
      showDialog('Choose a category', `Pick where to move ${formatCount(count)}.`);
      return;
    }

    setIsSubmitting(true);
    const { error } = await store.moveExpenses(category.id, targetId);
    if (error) showDialog('Could not move expenses', error.message);

    const isDeleted = !error && (await deleteCategory(store, category.id));
    setIsSubmitting(false);
    if (isDeleted) router.back();
  }

  return (
    <FormScreen
      title="Delete category"
      submitLabel="Move and delete"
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
