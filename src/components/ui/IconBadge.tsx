import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

/** An interface icon in a soft circle, beside a title. */
export function IconBadge({ icon }: { icon: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme.secondaryContainer }]}>
      <Icon name={icon} size={22} color={theme.onSecondaryContainer} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
