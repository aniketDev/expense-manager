import { useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type ScrollViewInstance,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BirdScene, type Scene } from '@/components/bird-scene';
import { ThemedText } from '@/components/themed-text';
import { HeroStatusBar } from '@/components/ui/HeroStatusBar';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { WaveEdge } from '@/components/ui/WaveEdge';
import { APP_NAME, TAGLINE } from '@/constants/brand';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Slide = {
  title: string;
  text: string;
  scene: Scene;
};

const SLIDES: Slide[] = [
  {
    scene: 'nest',
    title: `Welcome to ${APP_NAME}`,
    text: `${TAGLINE}. Note what you spend in seconds and see where your money goes.`,
  },
  {
    scene: 'coins',
    title: 'Budgets that keep you on track',
    text: 'Set a monthly budget overall or for each category, and get a heads-up before you go over.',
  },
  {
    scene: 'ring',
    title: 'See the bigger picture',
    text: 'Spending by category, month-by-month trends and comparisons with last month.',
  },
  {
    scene: 'flock',
    title: 'Share costs with others',
    text: 'Create a group for your home or a trip, split expenses any way you like and settle up.',
  },
  {
    scene: 'house',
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
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bandHeight = height * (height < 740 ? 0.4 : 0.48);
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
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* The band is pale in both modes, so the status bar needs dark icons. */}
      <HeroStatusBar />
      {/* Stays still while the pages move over it. */}
      <View style={[styles.band, { height: bandHeight }]}>
        <WaveEdge />
      </View>
      <View style={[styles.top, { top: insets.top }]}>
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
        {SLIDES.map(({ title, text, scene }, index) => (
          <View
            key={title}
            style={[styles.slide, { width }]}
            accessible
            accessibilityLabel={`${title}. ${text}`}
            accessibilityHint={`Page ${index + 1} of ${SLIDES.length}`}
          >
            <View style={[styles.picture, { height: bandHeight, paddingTop: insets.top + 24 }]}>
              <BirdScene scene={scene} width={Math.min(width * 0.72, bandHeight * 0.75)} />
            </View>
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

        <RaisedButton
          label={isLast ? 'Get started' : 'Next'}
          onPress={() => (isLast ? onDone(false) : goTo(page + 1))}
        />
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
    band: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      backgroundColor: theme.hero,
    },
    top: {
      position: 'absolute',
      right: 24,
      zIndex: 1,
      height: 48,
      justifyContent: 'center',
    },
    skip: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.onHero,
    },
    slide: {
      paddingHorizontal: 32,
      gap: 12,
    },
    picture: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 30,
    },
    title: {
      fontFamily: Fonts.heading,
      fontSize: 28,
      lineHeight: 38,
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
      backgroundColor: theme.accent,
    },
    secondary: {
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.accent,
    },
    hidden: {
      opacity: 0,
    },
  });
