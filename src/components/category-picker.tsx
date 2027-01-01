import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import type { Category } from '@/hooks/use-categories';
import { useCompactForm } from '@/hooks/use-compact-form';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  /** Opens the form for a new category, which is chosen once it has been added. */
  onAdd?: () => void;
  /** Two rows that scroll sideways, to the edges of a form with `FORM_PADDING`. */
  isScrolling?: boolean;
};

const FORM_PADDING = 20;
const COLUMN_WIDTH = 84;

export function CategoryPicker({ categories, value, onChange, onAdd, isScrolling = false }: Props) {
  const theme = useTheme();
  const isCompact = useCompactForm();
  // The categories there were when "New" was pressed, to spot the one that was added.
  const idsBeforeAdding = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!idsBeforeAdding.current) return;
    const added = categories.find(({ id }) => !idsBeforeAdding.current!.has(id));
    if (!added) return;
    idsBeforeAdding.current = null;
    onChange(added.id);
  }, [categories, onChange]);

  const options = [
    ...categories.map(({ id, name, icon }) => {
      const isSelected = id === value;
      return (
        <TouchableOpacity
          key={id}
          style={[
            styles.option,
            isCompact && styles.optionCompact,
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
          <CategoryIcon name={icon} size={isCompact ? 36 : 40} />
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
      );
    }),
    onAdd && (
      <TouchableOpacity
        key="new"
        style={[styles.option, isCompact && styles.optionCompact]}
        onPress={() => {
          idsBeforeAdding.current = new Set(categories.map(({ id }) => id));
          onAdd();
        }}
        accessibilityRole="button"
        accessibilityLabel="New category"
      >
        <View style={[styles.add, { borderColor: theme.textSecondary }]}>
          <Icon name="add" size={22} color={theme.textSecondary} />
        </View>
        <ThemedText style={[styles.name, { color: theme.textSecondary }]}>New</ThemedText>
      </TouchableOpacity>
    ),
  ].filter((option) => !!option);

  if (isScrolling) {
    return (
      <ScrollingRows selected={categories.findIndex(({ id }) => id === value)}>
        {options}
      </ScrollingRows>
    );
  }
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {options.map((option) => (
        <View key={option.key} style={styles.cell}>
          {option}
        </View>
      ))}
    </View>
  );
}

type ScrollingRowsProps = {
  /** The chosen option's position, kept in view; -1 when there is none. */
  selected: number;
  children: ReactNode[];
};

/** Fills two rows column by column, so the first options are the first ones in view. */
function ScrollingRows({ selected, children }: ScrollingRowsProps) {
  const { width, fontScale } = useWindowDimensions();
  const isCompact = useCompactForm();
  const scroller = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const [contentWidth, setContentWidth] = useState(0);
  // Room for the icon and a name of two lines, so that the rows line up.
  const rowHeight = (isCompact ? 54 : 62) + 32 * Math.max(fontScale, 1);

  // Also covers opening a form with a choice, and choosing a category that was just added.
  useEffect(() => {
    if (selected < 0 || contentWidth === 0) return;
    const start = FORM_PADDING + Math.floor(selected / 2) * COLUMN_WIDTH;
    const isInView = start >= offset.current && start + COLUMN_WIDTH <= offset.current + width;
    if (isInView) return;
    scroller.current?.scrollTo({ x: Math.max(start - (width - COLUMN_WIDTH) / 2, 0) });
  }, [selected, width, contentWidth]);

  const columns = [];
  for (let i = 0; i < children.length; i += 2) {
    columns.push(
      <View key={i} style={[styles.column, isCompact && styles.columnCompact]}>
        {children.slice(i, i + 2).map((option, row) => (
          <View key={row} style={{ height: rowHeight }}>
            {option}
          </View>
        ))}
      </View>,
    );
  }

  return (
    <ScrollView
      ref={scroller}
      horizontal
      style={styles.scroller}
      contentContainerStyle={styles.scrollerContent}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="radiogroup"
      scrollEventThrottle={32}
      onScroll={({ nativeEvent }) => {
        offset.current = nativeEvent.contentOffset.x;
      }}
      onContentSizeChange={setContentWidth}
    >
      {columns}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  scroller: {
    marginHorizontal: -FORM_PADDING,
  },
  scrollerContent: {
    paddingHorizontal: FORM_PADDING,
  },
  column: {
    width: COLUMN_WIDTH,
    gap: 6,
  },
  columnCompact: {
    gap: 2,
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
  optionCompact: {
    minHeight: 80,
    paddingVertical: 5,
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
