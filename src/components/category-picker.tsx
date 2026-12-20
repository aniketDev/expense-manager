import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Category } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
};

export function CategoryPicker({ categories, value, onChange }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {categories.map(({ id, name, icon, color }) => {
        const isSelected = id === value;
        return (
          <TouchableOpacity
            key={id}
            style={[
              styles.chip,
              {
                backgroundColor: isSelected ? color + '33' : theme.backgroundCard,
                borderColor: isSelected ? theme.text : theme.border,
              },
            ]}
            onPress={() => onChange(id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
          >
            <MaterialIcons name={getCategoryIcon(icon)} size={20} color={theme.text} />
            <ThemedText style={styles.name}>{name}</ThemedText>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 99,
    borderWidth: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
});
