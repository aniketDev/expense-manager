import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useEffect, useRef } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { ThemedText } from '@/components/themed-text';
import type { Category } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  /** Opens the form for a new category, which is chosen once it has been added. */
  onAdd?: () => void;
};

export function CategoryPicker({ categories, value, onChange, onAdd }: Props) {
  const theme = useTheme();
  // The categories there were when "New" was pressed, to spot the one that was added.
  const idsBeforeAdding = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!idsBeforeAdding.current) return;
    const added = categories.find(({ id }) => !idsBeforeAdding.current!.has(id));
    if (!added) return;
    idsBeforeAdding.current = null;
    onChange(added.id);
  }, [categories, onChange]);

  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {categories.map(({ id, name, icon }) => {
        const isSelected = id === value;
        return (
          <View key={id} style={styles.cell}>
            <TouchableOpacity
              style={[
                styles.option,
                isSelected && {
                  borderColor: theme.accent,
                  backgroundColor: theme.backgroundCard,
                },
              ]}
              onPress={() => onChange(id)}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ checked: isSelected }}
            >
              <CategoryIcon name={icon} size={40} />
              <ThemedText
                style={[
                  styles.name,
                  { color: isSelected ? theme.text : theme.textSecondary },
                  isSelected && styles.nameSelected,
                ]}
                // A single word shrinks to fit, rather than breaking in the middle.
                numberOfLines={name.includes(' ') ? 2 : 1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {name}
              </ThemedText>
            </TouchableOpacity>
          </View>
        );
      })}
      {onAdd && (
        <View style={styles.cell}>
          <TouchableOpacity
            style={styles.option}
            onPress={() => {
              idsBeforeAdding.current = new Set(categories.map(({ id }) => id));
              onAdd();
            }}
            accessibilityRole="button"
            accessibilityLabel="New category"
          >
            <View style={[styles.add, { borderColor: theme.textSecondary }]}>
              <MaterialIcons name="add" size={22} color={theme.textSecondary} />
            </View>
            <ThemedText style={[styles.name, { color: theme.textSecondary }]}>New</ThemedText>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  cell: {
    width: '25%',
    padding: 2,
  },
  option: {
    flexGrow: 1,
    minHeight: 86,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  name: {
    fontSize: 13,
    lineHeight: 16,
    textAlign: 'center',
  },
  nameSelected: {
    fontWeight: '600',
  },
  add: {
    width: 38,
    height: 38,
    margin: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
