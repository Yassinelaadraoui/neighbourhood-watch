import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FlagButton } from '@/components/flag-button';
import { RemotePhoto } from '@/components/remote-photo';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { timeAgo } from '@/lib/format';
import type { Post } from '@/lib/types';
import { useSession } from '@/providers/auth-provider';

export function PostCard({ post, full }: { post: Post; full?: boolean }) {
  const theme = useTheme();
  const { user } = useSession();
  const open = full ? undefined : () => router.push({ pathname: '/post/[id]', params: { id: post.id } });

  return (
    <Card onPress={open}>
      <View style={styles.head}>
        <Avatar name={post.authorName} />
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold">{post.authorName}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {post.areaName} · {timeAgo(post.createdAt)}
          </ThemedText>
        </View>
      </View>
      <ThemedText numberOfLines={full ? undefined : 6}>{post.text}</ThemedText>
      <RemotePhoto photoPath={post.photoPath} photoUrl={post.photoUrl} />
      <View style={styles.foot}>
        <View style={styles.stat}>
          <Icon name={Icons.comment} size={15} color={theme.textSecondary} />
          <ThemedText type="small" themeColor="textSecondary">
            {post.commentCount === 0 ? 'Reply' : `${post.commentCount} repl${post.commentCount === 1 ? 'y' : 'ies'}`}
          </ThemedText>
        </View>
        {post.authorId !== user.uid && <FlagButton target={{ kind: 'post', id: post.id }} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.one },
  stat: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
