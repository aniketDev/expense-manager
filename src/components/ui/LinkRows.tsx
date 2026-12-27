import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { LinkRow } from '@/components/ui/LinkRow';
import type { IconName } from '@/components/icon';

type Props = { links: { icon: IconName; label: string; onPress: () => void }[] };

/** Two links side by side, or one below the other when larger text needs the room. */
export function LinkRows({ links }: Props) {
  const fitInLine = useWindowDimensions().fontScale <= 1.2;

  return (
    <View style={[styles.links, fitInLine && styles.inLine]}>
      {links.map((link) => (
        <LinkRow key={link.label} {...link} isCompact={fitInLine} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  links: {
    gap: 12,
  },
  inLine: {
    flexDirection: 'row',
  },
});
