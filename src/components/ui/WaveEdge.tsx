import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

/** Ends a coloured band at the top of a screen in a wave. Put it inside the band. */
export function WaveEdge() {
  const theme = useTheme();

  return (
    <View style={styles.wave} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 390 30" preserveAspectRatio="none">
        <Path d="M0 24c60-24 130-22 195-8s135 14 195-10v25H0z" fill={theme.background} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wave: {
    position: 'absolute',
    left: 0,
    right: 0,
    // Overlaps the screen below by a point, so that no line shows between them.
    bottom: -1,
    height: 30,
  },
});
