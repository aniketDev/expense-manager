import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Category } from '@/hooks/use-categories';

type Props = {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
};

export function CategoryPicker({ categories, value, onChange }: Props) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {categories.map(({ id, name, icon, color }) => (
        <Chip
          key={id}
          label={name}
          icon={getCategoryIcon(icon)}
          color={color}
          isSelected={id === value}
          onPress={() => onChange(id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
