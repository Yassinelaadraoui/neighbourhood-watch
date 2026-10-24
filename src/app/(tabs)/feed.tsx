import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon, Icons } from '@/components/ui/icon';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { subscribeFeed } from '@/lib/posts';
import type { Post } from '@/lib/types';
import { useSession } from '@/providers/auth-provider';

export default function FeedScreen() {
  const theme = useTheme();
  const { profile } = useSession();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeFeed(
        profile.area,
        (next) => {
          setPosts(next);
          setError(null);
        },
        (e) => setError(e.message),
      ),
    [profile.area],
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <FlatList
        data={posts ?? []}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <ThemedText type="title">{profile.areaName}</ThemedText>
            <ThemedText themeColor="textSecondary">Posts from neighbours in and around your area</ThemedText>
            <Pressable
              onPress={() => router.push('/post/new')}
              style={[styles.composer, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <ThemedText themeColor="textSecondary" style={{ flex: 1 }}>
                Share something with your neighbours…
              </ThemedText>
              <Icon name={Icons.send} size={26} color={theme.tint} />
            </Pressable>
            {error && (
              <ThemedText type="small" style={{ color: theme.danger }}>
                Could not load the feed. {error}
              </ThemedText>
            )}
          </View>
        }
        ListEmptyComponent={
          posts === null ? (
            <ActivityIndicator style={{ marginTop: Spacing.five }} />
          ) : (
            <EmptyState
              icon={Icons.feed}
              title="It's quiet around here"
              body="Be the first to say hello, recommend a local tradesperson or share a lost-and-found."
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { gap: Spacing.two, marginBottom: Spacing.two },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
