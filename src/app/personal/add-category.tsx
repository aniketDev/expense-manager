import { CategoryForm } from '@/components/category-form';
import { useCategories } from '@/hooks/use-categories';
import { usePersonalStore } from '@/hooks/use-personal-store';

export default function AddCategory() {
  const store = usePersonalStore();
  const { categories } = useCategories();

  return (
    <CategoryForm
      title="Add category"
      submitLabel="Save category"
      otherCategories={categories}
      onSave={(fields) => store.addCategory(fields)}
    />
  );
}
