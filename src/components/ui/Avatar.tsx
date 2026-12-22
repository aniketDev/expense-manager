import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/utils/group';

type Props = {
  name: string;
  size?: number;
  /** Highlights the signed-in user. */
  isYou?: boolean;
};

/** A circle with a person's initials. Screen readers skip it; show the name beside it. */
export function Avatar({ name, size = 40, isYou = false }: Props) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: isYou ? theme.primary : theme.secondaryContainer,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <ThemedText
        style={{
          fontSize: size * 0.38,
          lineHeight: size * 0.5,
          fontWeight: '700',
          color: isYou ? theme.onPrimary : theme.onSecondaryContainer,
        }}
      >
        {initials(name)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
