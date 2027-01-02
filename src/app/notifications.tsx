import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GroupNotifications } from '@/components/group-notifications';
import { ThemedText } from '@/components/themed-text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TimeRow } from '@/components/ui/TimeRow';
import { Fonts, type Theme } from '@/constants/theme';
import { useDueReminders } from '@/hooks/use-due-reminders';
import { useNotificationPermission } from '@/hooks/use-notification-permission';
import { useReminder } from '@/hooks/use-reminder';
import { useTheme } from '@/hooks/use-theme';

export default function NotificationSettings() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { reminder, changeReminder } = useReminder();
  const { dueReminders, changeDueReminders } = useDueReminders();
  const { permission, requestPermission } = useNotificationPermission();

  // Either the phone won't ask again, or something is on that can't arrive.
  const isBlocked =
    !!permission && !permission.granted && (!permission.canAskAgain || !!reminder?.isOn);

  async function turnReminder(isOn: boolean) {
    if (!reminder) return;
    if (isOn && !(await requestPermission())) return;
    changeReminder({ ...reminder, isOn });
  }

  async function turnDueReminders(isOn: boolean) {
    if (!dueReminders) return;
    if (isOn && !(await requestPermission())) return;
    changeDueReminders({ ...dueReminders, isOn });
  }
  // On from the start, but nothing arrives until the phone allows it.
  const isRemindedOfDue = !!dueReminders?.isOn && !!permission?.granted;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Notifications" />

      {reminder && dueReminders && permission && (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {isBlocked && (
            <View style={styles.blocked}>
              <ThemedText style={styles.blockedTitle} accessibilityRole="header">
                Your phone is blocking these
              </ThemedText>
              <ThemedText style={styles.blockedText}>
                Allow notifications for SpendNest in your phone&apos;s settings to get the ones you
                choose here.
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

          <View style={isBlocked && styles.dimmed}>
            <SectionHeader title="Daily reminder" />
            <View style={styles.card}>
              <SwitchRow
                label="Remind me to add expenses"
                description="Not on days you've added one"
                isOn={reminder.isOn}
                onChange={turnReminder}
                isDisabled={isBlocked}
              />
              {reminder.isOn && (
                <View style={styles.divided}>
                  <TimeRow
                    label="Time"
                    value={new Date(2000, 0, 1, reminder.hour, reminder.minute)}
                    onChange={(date) =>
                      changeReminder({
                        ...reminder,
                        hour: date.getHours(),
                        minute: date.getMinutes(),
                      })
                    }
                    isDisabled={isBlocked}
                  />
                </View>
              )}
            </View>
          </View>

          <View style={isBlocked && styles.dimmed}>
            <SectionHeader title="Upcoming payments" />
            <View style={styles.card}>
              <SwitchRow
                label="Remind me of payments"
                description="On the day they are due"
                isOn={isRemindedOfDue}
                onChange={turnDueReminders}
                isDisabled={isBlocked}
              />
              {isRemindedOfDue && (
                <>
                  <View style={styles.divided}>
                    <SwitchRow
                      label="Also the day before"
                      isOn={dueReminders.dayBefore}
                      onChange={(dayBefore) => changeDueReminders({ ...dueReminders, dayBefore })}
                      isDisabled={isBlocked}
                    />
                  </View>
                  <View style={styles.divided}>
                    <TimeRow
                      label="Time"
                      value={new Date(2000, 0, 1, dueReminders.hour, dueReminders.minute)}
                      onChange={(date) =>
                        changeDueReminders({
                          ...dueReminders,
                          hour: date.getHours(),
                          minute: date.getMinutes(),
                        })
                      }
                      isDisabled={isBlocked}
                    />
                  </View>
                </>
              )}
            </View>
          </View>

          <GroupNotifications
            isBlocked={isBlocked}
            canTurnOn={!permission.granted && permission.canAskAgain}
            onTurnOn={requestPermission}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
      gap: 16,
    },
    blocked: {
      padding: 20,
      borderRadius: 26,
      backgroundColor: theme.hero,
    },
    blockedTitle: {
      fontFamily: Fonts.heading,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600',
      color: theme.onHero,
    },
    blockedText: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.onHero,
    },
    openSettings: {
      alignSelf: 'flex-start',
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 18,
      marginTop: 12,
      borderRadius: 22,
      backgroundColor: theme.onHero,
    },
    openSettingsLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.hero,
    },
    dimmed: {
      opacity: 0.45,
    },
    card: {
      paddingHorizontal: 16,
      borderWidth: 1,
      borderRadius: 20,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    divided: {
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
  });
