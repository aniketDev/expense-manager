import { ScrollView, StyleSheet } from 'react-native';

import { PERSONAL } from '@/components/add-to-row';
import { Chip } from '@/components/ui/Chip';
import type { GroupSummary } from '@/hooks/use-groups';

/** Everything the user spent: their personal expenses and their shares in groups. */
export const ALL = 'all';

type Props = {
  groups: GroupSummary[];
  /** `PERSONAL`, `ALL` or a group's ID. */
  value: string;
  onChange: (place: string) => void;
};

/** Chooses whose spending a tab shows. Only for people in groups. */
export function PlaceSwitcher({ groups, value, onChange }: Props) {
  const places = [{ id: PERSONAL, name: 'Personal' }, { id: ALL, name: 'All' }, ...groups];

  return (
    <ScrollView
      horizontal
      style={styles.scroller}
      contentContainerStyle={styles.chips}
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel="Spending to show"
    >
      {places.map(({ id, name }) => (
        <Chip key={id} label={name} isSelected={id === value} onPress={() => onChange(id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: {
    flexGrow: 0,
    // To the edges of the screen, which has a padding of 20.
    marginHorizontal: -20,
  },
  chips: {
    gap: 8,
    paddingHorizontal: 20,
  },
});
