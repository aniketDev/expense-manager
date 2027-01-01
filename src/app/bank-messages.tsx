import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BirdScene } from '@/components/bird-scene';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { IconBadge } from '@/components/ui/IconBadge';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Fonts, type Theme } from '@/constants/theme';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { useTheme } from '@/hooks/use-theme';
import { getFirstDay } from '@/utils/bank-inbox';
import { countPayments, sumPayments } from '@/utils/bank-summary';
import { parseDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const POINTS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'message',
    title: 'Finds your payments',
    text: 'When you open the app, SpendNest looks through the SMS messages on your phone for payments.',
  },
  {
    icon: 'phone',
    title: 'Messages stay on your phone',
    text: 'They are never sent to us or to anyone else. Only the expenses you add are saved.',
  },
  { icon: 'check', title: 'You decide', text: 'Nothing is added until you say so.' },
];

/** What reading bank messages means, until it has been turned on; its settings after that. */
export default function BankMessages() {
  const styles = createStyles(useTheme());
  const router = useRouter();
  const { isAvailable, since, turnOn } = useBankMessages();
  const [isStarting, setIsStarting] = useState(false);

  async function start() {
    setIsStarting(true);
    const count = await turnOn();
    // Straight to the payments. Without any, or if the phone blocks it, this page says so.
    if (count) router.replace('/review-payments');
    else setIsStarting(false);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Bank messages" />
      {isAvailable &&
        // The introduction stays until it's known where to go next.
        (since && !isStarting ? (
          <Settings since={since} />
        ) : (
          <Introduction onStart={start} isStarting={isStarting} />
        ))}
    </SafeAreaView>
  );
}

type IntroductionProps = { onStart: () => void; isStarting: boolean };

function Introduction({ onStart, isStarting }: IntroductionProps) {
  const styles = createStyles(useTheme());
  const router = useRouter();
  const { closeOffer } = useBankMessages();

  return (
    <ScrollView contentContainerStyle={styles.introduction} showsVerticalScrollIndicator={false}>
      <View style={styles.picture}>
        <BirdScene scene="nest" width={170} />
      </View>
      <ThemedText style={styles.heading} accessibilityRole="header">
        Expenses from your bank messages
      </ThemedText>
      {POINTS.map(({ icon, title, text }) => (
        <View key={title} style={styles.point}>
          <IconBadge icon={icon} />
          <View style={styles.pointText}>
            <ThemedText style={styles.pointTitle}>{title}</ThemedText>
            <ThemedText style={styles.text}>{text}</ThemedText>
          </View>
        </View>
      ))}
      <View style={styles.introductionEnd}>
        <ThemedText style={styles.hint}>
          Android will ask about sending and viewing SMS. SpendNest can only read them.
        </ThemedText>
        <RaisedButton label="Continue" onPress={onStart} isBusy={isStarting} />
        <TouchableOpacity
          style={styles.notNow}
          onPress={() => {
            closeOffer();
            router.back();
          }}
          accessibilityRole="button"
        >
          <ThemedText style={styles.notNowLabel}>Not now</ThemedText>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function Settings({ since }: { since: string }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { isOn, isBlocked, payments, turnOn, turnOff } = useBankMessages();
  const firstDay = parseDateString(getFirstDay(since)).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <ScrollView contentContainerStyle={styles.settings} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <SwitchRow
          label="Find payments in messages"
          description={isOn ? `From ${firstDay}` : 'Off'}
          isOn={isOn}
          onChange={(isOn) => (isOn ? void turnOn() : turnOff())}
        />
        {payments.length > 0 && (
          <TouchableOpacity
            style={styles.review}
            onPress={() => router.push('/review-payments')}
            accessibilityRole="button"
          >
            <View style={styles.pointText}>
              <ThemedText style={styles.reviewTitle}>
                {countPayments(payments.length)} to review
              </ThemedText>
              <ThemedText style={styles.reviewTotal}>
                {formatCurrency(sumPayments(payments))}
              </ThemedText>
            </View>
            <Icon name="chevron-right" size={24} color={theme.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {isBlocked && (
        <View style={styles.blocked}>
          <ThemedText style={styles.blockedTitle} accessibilityRole="header">
            Your phone is blocking SMS access
          </ThemedText>
          <ThemedText style={styles.blockedText}>
            To use this, open the app&apos;s settings, then Permissions, and allow SMS.
          </ThemedText>
          <TouchableOpacity
            style={styles.openSettings}
            onPress={() => Linking.openSettings()}
            accessibilityRole="button"
          >
            <ThemedText style={styles.openSettingsLabel}>Open settings</ThemedText>
          </TouchableOpacity>
        </View>
      )}

      <View>
        <ThemedText style={styles.sectionTitle} accessibilityRole="header">
          How it works
        </ThemedText>
        <ThemedText style={styles.text}>
          SpendNest looks for payments in your SMS messages when you open the app. It leaves out
          codes, money you receive, refunds, bill reminders and cash withdrawals. Messages are never
          sent from your phone.
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    introduction: {
      flexGrow: 1,
      gap: 20,
      paddingHorizontal: 20,
      paddingBottom: 8,
    },
    picture: {
      alignItems: 'center',
      paddingVertical: 20,
      borderRadius: 26,
      backgroundColor: theme.hero,
    },
    heading: {
      fontFamily: Fonts.heading,
      fontSize: 25,
      lineHeight: 34,
      fontWeight: '700',
    },
    point: {
      flexDirection: 'row',
      gap: 14,
    },
    pointText: {
      flex: 1,
    },
    pointTitle: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '700',
    },
    text: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.textSecondary,
    },
    introductionEnd: {
      flexGrow: 1,
      justifyContent: 'flex-end',
    },
    hint: {
      marginBottom: 16,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    notNow: {
      alignSelf: 'center',
      minHeight: 48,
      justifyContent: 'center',
      paddingHorizontal: 16,
      marginTop: 6,
    },
    notNowLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    settings: {
      gap: 22,
      paddingHorizontal: 20,
      paddingBottom: 24,
    },
    card: {
      paddingHorizontal: 16,
      borderWidth: 1,
      borderRadius: 20,
      borderColor: theme.border,
      backgroundColor: theme.backgroundCard,
    },
    review: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 64,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    reviewTitle: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '600',
    },
    reviewTotal: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    blocked: {
      paddingTop: 16,
      paddingHorizontal: 16,
      paddingBottom: 6,
      borderRadius: 20,
      backgroundColor: theme.secondaryContainer,
    },
    blockedTitle: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '700',
      color: theme.onSecondaryContainer,
    },
    blockedText: {
      marginTop: 4,
      fontSize: 15,
      lineHeight: 21,
      color: theme.onSecondaryContainer,
    },
    openSettings: {
      alignSelf: 'flex-start',
      minHeight: 48,
      justifyContent: 'center',
    },
    openSettingsLabel: {
      fontSize: 15,
      fontWeight: '700',
      textDecorationLine: 'underline',
      color: theme.onSecondaryContainer,
    },
    sectionTitle: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 30,
      fontWeight: '600',
    },
  });
