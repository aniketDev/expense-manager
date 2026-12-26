import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import type { GroupMember } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';

const SIZE = 38;
const SMALL = 24;

type Props = {
  members: GroupMember[];
  userId: string | undefined;
};

/** A group's picture, as wide as a category's icon: two members' initials, other people first. */
export function GroupAvatar({ members, userId }: Props) {
  const theme = useTheme();
  const isYou = (member: GroupMember) => member.user_id === userId;
  const [first, second] = [...members].sort((a, b) => Number(isYou(a)) - Number(isYou(b)));

  if (!first) return <View style={styles.box} />;
  if (!second) return <Avatar name={first.display_name} size={SIZE} isYou={isYou(first)} />;
  return (
    <View style={styles.box}>
      <Avatar name={second.display_name} size={SMALL} isYou={isYou(second)} />
      <View style={[styles.front, { backgroundColor: theme.background }]}>
        <Avatar name={first.display_name} size={SMALL} isYou={isYou(first)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: SIZE,
    height: SIZE,
  },
  front: {
    position: 'absolute',
    right: -5,
    bottom: -4,
    // A gap in the background's colour around the one in front.
    padding: 2,
    borderRadius: SMALL,
  },
});
