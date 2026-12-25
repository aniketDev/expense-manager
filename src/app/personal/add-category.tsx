import { CategoryForm } from '@/components/category-form';
import { useCategories } from '@/hooks/use-categories';
import { usePersonalStore } from '@/hooks/use-personal-store';

export default function AddCategory() {
  const store = usePersonalStore();
  const { categories } = useCategories();

  return (
    <CategoryForm
      title="Add Category"
      submitLabel="Save Category"
      otherCategories={categories}
      onSave={(fields) => store.addCategory(fields)}
    />
  );
}
