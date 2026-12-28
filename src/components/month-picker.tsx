import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, getCurrentMonth, parseDateString } from '@/utils/date';

type Props = {
  /** The month being viewed, as `YYYY-MM-01`. */
  month: string;
  onChoose: (month: string) => void;
  onClose: () => void;
};

/** A sheet with a year's months, for going further than a few months. Mount it to open it. */
export function MonthPicker({ month, onChoose, onClose }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { bottom } = useSafeAreaInsets();
  const current = getCurrentMonth();
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const isLatestYear = year >= Number(current.slice(0, 4));
  const months = Array.from(
    { length: 12 },
    (_, index) => `${year}-${String(index + 1).padStart(2, '0')}-01`,
  );

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
      />
      <Animated.View
        entering={SlideInDown.duration(250)}
        style={[styles.sheet, { paddingBottom: bottom + 16 }]}
        accessibilityViewIsModal
      >
        <View style={styles.years}>
          <TouchableOpacity
            style={styles.arrow}
            onPress={() => setYear(year - 1)}
            accessibilityRole="button"
            accessibilityLabel="Previous year"
          >
            <Icon name="chevron-left" size={28} color={theme.text} />
          </TouchableOpacity>
          <ThemedText style={styles.year} accessibilityLiveRegion="polite">
            {year}
          </ThemedText>
          <TouchableOpacity
            style={[styles.arrow, isLatestYear && styles.disabled]}
            onPress={() => setYear(year + 1)}
            disabled={isLatestYear}
            accessibilityRole="button"
            accessibilityLabel="Next year"
            accessibilityState={{ disabled: isLatestYear }}
          >
            <Icon name="chevron-right" size={28} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {months.map((value) => {
            const isSelected = value === month;
            const isFuture = value > current;
            return (
              <View key={value} style={styles.cell}>
                <TouchableOpacity
                  style={[
                    styles.month,
                    value === current && styles.current,
                    isSelected && styles.selected,
                    isFuture && styles.disabled,
                  ]}
                  onPress={() => onChoose(value)}
                  disabled={isFuture}
                  accessibilityRole="button"
                  accessibilityLabel={formatMonth(value)}
                  accessibilityState={{ selected: isSelected, disabled: isFuture }}
                >
                  <ThemedText
                    style={[styles.monthText, isSelected && styles.selectedText]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.4}
                  >
                    {parseDateString(value).toLocaleDateString(undefined, { month: 'short' })}
                  </ThemedText>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {month !== current && (
          <TouchableOpacity
            style={styles.today}
            onPress={() => onChoose(current)}
            accessibilityRole="button"
          >
            <ThemedText style={styles.todayText}>Go to this month</ThemedText>
          </TouchableOpacity>
        )}
      </Animated.View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.scrim,
    },
    sheet: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingTop: 16,
      paddingHorizontal: 16,
      gap: 12,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: theme.backgroundCard,
    },
    years: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    arrow: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    disabled: {
      opacity: 0.3,
    },
    year: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 32,
      fontWeight: '600',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    cell: {
      width: '25%',
      padding: 5,
    },
    month: {
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    current: {
      borderColor: theme.accent,
    },
    selected: {
      borderColor: theme.primary,
      backgroundColor: theme.primary,
    },
    monthText: {
      fontSize: 16,
      fontWeight: '600',
    },
    selectedText: {
      fontWeight: '700',
      color: theme.onPrimary,
    },
    today: {
      minHeight: 44,
      alignSelf: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    todayText: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.accent,
    },
  });
