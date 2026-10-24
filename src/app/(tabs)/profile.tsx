import { router } from 'expo-router';
import { updateDoc } from 'firebase/firestore';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { userRef } from '@/lib/users';
import { useAuth, useSession } from '@/providers/auth-provider';

function Row({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={20} color={theme.tint} />
      <ThemedText style={{ flex: 1 }}>{label}</ThemedText>
      <Icon name={Icons.chevron} size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const { user, profile } = useSession();
  const { signOut } = useAuth();

  const moveNeighbourhood = () =>
    Alert.alert('Move neighbourhood?', 'You will need to confirm your new home location from there.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Move', onPress: () => updateDoc(userRef(user.uid), { verifiedAt: null }) },
    ]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Avatar name={profile.displayName} size={72} />
          <ThemedText type="subtitle">{profile.displayName}</ThemedText>
          <View style={styles.verified}>
            <Icon name={Icons.shield} size={16} color={theme.success} />
            <ThemedText type="small" style={{ color: theme.success }}>
              Verified neighbour in {profile.areaName}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {user.email}
          </ThemedText>
        </View>

        <Card>
          {profile.role === 'moderator' && (
            <Row icon={Icons.flag} label="Moderation queue" onPress={() => router.push('/moderation')} />
          )}
          <Row icon={Icons.shield} label="Community guidelines" onPress={() => router.push('/guidelines')} />
          <Row icon={Icons.pin} label="Move neighbourhood" onPress={moveNeighbourhood} />
        </Card>

        <Button title="Sign out" variant="danger" onPress={signOut} />
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          Crime and antisocial behaviour data from data.police.uk, Open Government Licence v3.0.
        </ThemedText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  hero: { alignItems: 'center', gap: Spacing.two, marginVertical: Spacing.four },
  verified: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two + 2 },
});
