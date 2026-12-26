import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  /** Adds a link. */
  onSeeAll?: () => void;
  linkLabel?: string;
};

export function SectionHeader({ title, onSeeAll, linkLabel = 'See all' }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.header}>
      <ThemedText style={styles.title} accessibilityRole="header">
        {title}
      </ThemedText>
      {onSeeAll && (
        <TouchableOpacity
          style={styles.link}
          onPress={onSeeAll}
          accessibilityRole="button"
          accessibilityLabel={`${linkLabel} ${title.toLowerCase()}`}
        >
          <ThemedText style={[styles.linkText, { color: theme.accent }]}>{linkLabel}</ThemedText>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  title: {
    flexShrink: 1,
    fontFamily: Fonts.heading,
    fontSize: 21,
    lineHeight: 30,
    fontWeight: '600',
  },
  link: {
    height: 44,
    justifyContent: 'center',
    paddingLeft: 16,
  },
  linkText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
