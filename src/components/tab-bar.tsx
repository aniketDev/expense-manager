import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Fragment, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { AddButton } from '@/components/ui/AddButton';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useTheme } from '@/hooks/use-theme';

const BAR_HEIGHT = 62;
/** How far the add button stands above the bar. */
const RAISED = 40;

const TABS: Record<string, { label: string; icon: ComponentProps<typeof MaterialIcons>['name'] }> =
  {
    '(home)': { label: 'Home', icon: 'home' },
    expenses: { label: 'Expenses', icon: 'receipt-long' },
    insights: { label: 'Insights', icon: 'donut-large' },
    groups: { label: 'Groups', icon: 'group' },
  };

/** Space a tab's content needs at the bottom to scroll clear of the bar and its button. */
export function useTabBarSpace() {
  const { bottom } = useSafeAreaInsets();
  return BAR_HEIGHT + RAISED + bottom + 16;
}

/** The app's tabs, with a raised button for adding between them. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthContext();
  const isAddingGroup = state.routes[state.index].name === 'groups' && !!session;

  return (
    // Only the button is drawn above the bar; touches beside it go to the screen.
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={[styles.bar, { height: BAR_HEIGHT + bottom, paddingBottom: bottom }]}>
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const isFocused = state.index === index;
          const color = isFocused ? theme.accent : theme.textSecondary;

          return (
            <Fragment key={route.key}>
              {index === 2 && <View style={styles.gap} />}
              <Pressable
                style={styles.tab}
                onPress={() => {
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!isFocused && !event.defaultPrevented) navigateToTab(route.key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={tab.label}
              >
                <MaterialIcons name={tab.icon} size={25} color={color} />
                <ThemedText
                  style={[styles.label, { color }, isFocused && styles.labelFocused]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                >
                  {tab.label}
                </ThemedText>
              </Pressable>
            </Fragment>
          );
        })}
      </View>
      <View style={styles.add}>
        <AddButton
          label={isAddingGroup ? 'Create group' : 'Add expense'}
          onPress={() => router.push(isAddingGroup ? '/create-group' : '/personal/add-expense')}
        />
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingTop: RAISED,
    },
    bar: {
      flexDirection: 'row',
      paddingHorizontal: 8,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
      backgroundColor: theme.background,
    },
    tab: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    label: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
    },
    labelFocused: {
      fontWeight: '700',
    },
    gap: {
      width: 88,
    },
    add: {
      position: 'absolute',
      top: 0,
      alignSelf: 'center',
    },
  });
