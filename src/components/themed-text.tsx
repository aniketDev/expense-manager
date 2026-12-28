import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ThemedText({ style, ...props }: TextProps) {
  const theme = useTheme();

  return <Text style={[styles.text, { color: theme.text }, style]} {...props} />;
}

const styles = StyleSheet.create({
  text: {
    fontFamily: Fonts.body,
    fontSize: 16,
    fontWeight: 500,
  },
});
