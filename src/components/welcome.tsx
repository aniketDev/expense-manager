import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRef, useState, type ComponentProps } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type ScrollViewInstance,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { APP_NAME, TAGLINE } from '@/constants/brand';
import type { Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Slide = {
  title: string;
  text: string;
  /** The app icon when left out. */
  icon?: ComponentProps<typeof MaterialIcons>['name'];
};

const SLIDES: Slide[] = [
  {
    title: `Welcome to ${APP_NAME}`,
    text: `${TAGLINE}. Note what you spend in seconds and see where your money goes.`,
  },
  {
    icon: 'savings',
    title: 'Budgets that keep you on track',
    text: 'Set a monthly budget overall or for each category, and get a heads-up before you go over.',
  },
  {
    icon: 'insights',
    title: 'See the bigger picture',
    text: 'Spending by category, month-by-month trends and comparisons with last month.',
  },
  {
    icon: 'groups',
    title: 'Share costs with others',
    text: 'Create a group for your home or a trip, split expenses any way you like and settle up.',
  },
  {
    icon: 'lock',
    title: 'No account needed',
    text: 'Start right away. Your expenses stay on this phone and work offline. Sign in any time to keep them safe in your account and to use groups.',
  },
];

type Props = {
  /** Called when the person is done; `signIn` when they chose to sign in. */
  onDone: (signIn: boolean) => void;
};

/** Swipeable introduction, shown once on first launch. */
export function Welcome({ onDone }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { width } = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const isLast = page === SLIDES.length - 1;

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  function goTo(next: number) {
    scroller.current?.scrollTo({ x: next * width, animated: true });
    setPage(next);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.top}>
        {!isLast && (
          <TouchableOpacity
            onPress={() => goTo(SLIDES.length - 1)}
            accessibilityRole="button"
            hitSlop={12}
          >
            <ThemedText style={styles.skip}>Skip</ThemedText>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
      >
        {SLIDES.map(({ title, text, icon }, index) => (
          <View
            key={title}
            style={[styles.slide, { width }]}
            accessible
            accessibilityLabel={`${title}. ${text}`}
            accessibilityHint={`Page ${index + 1} of ${SLIDES.length}`}
          >
            {icon ? (
              <View style={styles.iconCircle}>
                <MaterialIcons name={icon} size={72} color={theme.iconAccent} />
              </View>
            ) : (
              <Image
                source={require('@/assets/images/icon.png')}
                style={styles.appIcon}
                accessibilityIgnoresInvertColors
              />
            )}
            <ThemedText style={styles.title}>{title}</ThemedText>
            <ThemedText style={styles.text}>{text}</ThemedText>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map(({ title }, index) => (
            <View key={title} style={[styles.dot, index === page && styles.dotActive]} />
          ))}
        </View>

        <TouchableOpacity
          style={styles.primary}
          onPress={() => (isLast ? onDone(false) : goTo(page + 1))}
          accessibilityRole="button"
        >
          <ThemedText style={styles.primaryText}>{isLast ? 'Get started' : 'Next'}</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.secondary, !isLast && styles.hidden]}
          onPress={() => onDone(true)}
          disabled={!isLast}
          accessibilityRole="button"
          accessibilityElementsHidden={!isLast}
          importantForAccessibility={isLast ? 'auto' : 'no-hide-descendants'}
        >
          <ThemedText style={styles.secondaryText}>I already have an account</ThemedText>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    top: {
      height: 48,
      paddingHorizontal: 24,
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    skip: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    slide: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 36,
      gap: 20,
    },
    appIcon: {
      width: 148,
      height: 148,
      borderRadius: 36,
      marginBottom: 12,
    },
    iconCircle: {
      width: 148,
      height: 148,
      borderRadius: 74,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
      backgroundColor: theme.backgroundElement,
    },
    title: {
      fontSize: 26,
      lineHeight: 34,
      fontWeight: '700',
      textAlign: 'center',
    },
    text: {
      fontSize: 16,
      lineHeight: 24,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    bottom: {
      paddingHorizontal: 24,
      paddingBottom: 16,
      gap: 12,
    },
    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      marginBottom: 12,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.outlineVariant,
    },
    dotActive: {
      width: 24,
      backgroundColor: theme.primary,
    },
    primary: {
      height: 56,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
    },
    primaryText: {
      fontSize: 17,
      fontWeight: '700',
      color: theme.onPrimary,
    },
    secondary: {
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.primary,
    },
    hidden: {
      opacity: 0,
    },
  });
