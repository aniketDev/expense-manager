import { PersonalSummaryCard } from '@/components/personal-summary-card';
import { ThemedText } from '@/components/themed-text';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Theme } from '@/constants/theme';

const MOCK_GROUPS = [
  {
    id: '1',
    name: 'Home Expenses',
    users: [
      'https://i.pravatar.cc/100?img=1',
      'https://i.pravatar.cc/100?img=2',
      'https://i.pravatar.cc/100?img=3',
    ],
    spent: 1850.0,
    budget: 2000.0,
    icon: 'home' as const,
  },
  {
    id: '2',
    name: 'Trip to Bali',
    users: ['https://i.pravatar.cc/100?img=4', 'https://i.pravatar.cc/100?img=5'],
    spent: 3200.0,
    budget: 5000.0,
    icon: 'flight' as const,
  },
  {
    id: '3',
    name: 'Shared Apartment',
    users: [
      'https://i.pravatar.cc/100?img=6',
      'https://i.pravatar.cc/100?img=7',
      'https://i.pravatar.cc/100?img=8',
      'https://i.pravatar.cc/100?img=9',
    ],
    spent: 450.0,
    budget: 1000.0,
    icon: 'apartment' as const,
  },
];

export default function Dashboard() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();

  const { expenses, total, error } = useMonthlyExpenses();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText style={styles.title}>Financier</ThemedText>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.navigate('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <MaterialIcons name="person" size={24} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.personalSection}>
          <ThemedText style={styles.groupsTitle}>Personal</ThemedText>
          <PersonalSummaryCard expenses={expenses} total={total} error={error} linkToPersonal />
        </View>

        <View style={styles.groupsHeader}>
          <ThemedText style={styles.groupsTitle}>My Groups</ThemedText>
        </View>

        {MOCK_GROUPS.map((group) => {
          const groupPercentage = (group.spent / group.budget) * 100;
          return (
            <TouchableOpacity
              key={group.id}
              style={styles.groupCard}
              onPress={() => router.push(`/group/${group.id}`)}
            >
              <View style={styles.groupCardHeader}>
                <View style={styles.groupIconContainer}>
                  <MaterialIcons name={group.icon} size={24} color={theme.iconAccent} />
                </View>
                <View style={styles.groupInfo}>
                  <ThemedText style={styles.groupName}>{group.name}</ThemedText>
                  <View style={styles.avatarStack}>
                    {group.users.slice(0, 3).map((uri, index) => (
                      <Image
                        key={index}
                        source={{ uri }}
                        style={[styles.avatar, { marginLeft: index > 0 ? -10 : 0 }]}
                      />
                    ))}
                    {group.users.length > 3 && (
                      <View style={[styles.avatarMore, { marginLeft: -10 }]}>
                        <ThemedText style={styles.avatarMoreText}>
                          +{group.users.length - 3}
                        </ThemedText>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.groupAmountContainer}>
                  <ThemedText style={styles.groupAmount}>{formatCurrency(group.spent)}</ThemedText>
                </View>
              </View>

              <View style={styles.groupProgressContainer}>
                <View style={styles.groupProgressHeader}>
                  <ThemedText style={styles.groupProgressText}>
                    Budget: {formatCurrency(group.budget, 0)}
                  </ThemedText>
                  <ThemedText style={styles.groupProgressText}>
                    {Math.round(groupPercentage)}%
                  </ThemedText>
                </View>
                <ProgressBar
                  percent={groupPercentage}
                  color={theme.progressFillGroup}
                  trackColor={theme.progressBackgroundGroup}
                />
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.8}
        onPress={() => router.push('/create-group')}
      >
        <MaterialIcons name="add" size={28} color={theme.onPrimary} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    container: {
      padding: 24,
      paddingBottom: 48,
      gap: 24,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    title: {
      fontSize: 24,
      color: theme.text,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    profileButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.backgroundCard,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
    },
    personalSection: {
      gap: 16,
    },
    groupsHeader: {
      marginTop: 8,
      marginBottom: 8,
    },
    groupsTitle: {
      fontSize: 20,
      color: theme.text,
      fontWeight: '600',
      letterSpacing: -0.5,
    },
    groupCard: {
      backgroundColor: theme.backgroundCard,
      borderRadius: 16,
      padding: 20,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.04,
      shadowRadius: 12,
      elevation: 2,
      marginBottom: 16,
      gap: 16,
    },
    groupCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    groupIconContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.backgroundElement,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    groupInfo: {
      flex: 1,
      gap: 8,
    },
    groupName: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.text,
    },
    avatarStack: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    avatar: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: theme.backgroundCard,
      backgroundColor: theme.backgroundElement,
    },
    avatarMore: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: theme.backgroundCard,
      backgroundColor: theme.backgroundElement,
      justifyContent: 'center',
      alignItems: 'center',
    },
    avatarMoreText: {
      fontSize: 10,
      fontWeight: '600',
      color: theme.text,
    },
    groupAmountContainer: {
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    groupAmount: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.text,
    },
    groupProgressContainer: {
      gap: 8,
    },
    groupProgressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    groupProgressText: {
      fontSize: 12,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    fab: {
      position: 'absolute',
      bottom: 100,
      right: 24,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 6,
    },
  });
