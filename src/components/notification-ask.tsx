import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { Fonts, type Theme } from '@/constants/theme';
import { useNotificationPermission } from '@/hooks/use-notification-permission';
import { useTheme } from '@/hooks/use-theme';

const ASKED_KEY = 'spendnest.asked-notifications';

/**
 * A sheet offering notifications, for a group just created or joined. Shows only once on a phone,
 * and only if the phone can still ask; the Notifications page offers them after that.
 */
export function NotificationAsk({ groupName }: { groupName: string }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { bottom } = useSafeAreaInsets();
  const { requestPermission } = useNotificationPermission();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(ASKED_KEY), Notifications.getPermissionsAsync()])
      .then(([asked, { granted, canAskAgain }]) => {
        if (!asked && !granted && canAskAgain) setIsOpen(true);
      })
      .catch(() => {});
  }, []);

  function close() {
    setIsOpen(false);
    AsyncStorage.setItem(ASKED_KEY, new Date().toISOString()).catch(() => {});
  }

  if (!isOpen) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <Pressable
        style={styles.backdrop}
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel="Close"
      />
      <Animated.View
        entering={SlideInDown.duration(250)}
        style={[styles.sheet, { paddingBottom: bottom + 16 }]}
        accessibilityViewIsModal
      >
        <View style={styles.icon}>
          <Icon name="bell" size={36} color={theme.onSecondaryContainer} />
        </View>
        <ThemedText style={styles.title} accessibilityRole="header">
          Hear about {groupName}
        </ThemedText>
        <ThemedText style={styles.text}>
          Get a notification when someone adds an expense you share, records a payment with you, or
          the budget is nearly used.
        </ThemedText>
        <View style={styles.button}>
          <RaisedButton
            label="Turn on notifications"
            onPress={() => {
              close();
              requestPermission();
            }}
          />
        </View>
        <TouchableOpacity style={styles.notNow} onPress={close} accessibilityRole="button">
          <ThemedText style={styles.notNowText}>Not now</ThemedText>
        </TouchableOpacity>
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
      alignItems: 'center',
      paddingTop: 28,
      paddingHorizontal: 24,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: theme.backgroundCard,
    },
    icon: {
      width: 72,
      height: 72,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 36,
      backgroundColor: theme.secondaryContainer,
    },
    title: {
      marginTop: 14,
      marginBottom: 4,
      fontFamily: Fonts.heading,
      fontSize: 24,
      lineHeight: 34,
      fontWeight: '600',
      textAlign: 'center',
    },
    text: {
      marginBottom: 20,
      fontSize: 16,
      lineHeight: 23,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    button: {
      alignSelf: 'stretch',
    },
    notNow: {
      minHeight: 48,
      justifyContent: 'center',
      paddingHorizontal: 24,
      marginTop: 8,
    },
    notNowText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.accent,
    },
  });
