import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlagButton } from '@/components/flag-button';
import { ModerationNotice } from '@/components/moderation-notice';
import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon, Icons } from '@/components/ui/icon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { timeAgo } from '@/lib/format';
import { checkText } from '@/lib/moderation';
import { addComment, subscribeComments, subscribePost } from '@/lib/posts';
import type { Comment, Post } from '@/lib/types';
import { useSession } from '@/providers/auth-provider';

export default function PostScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile } = useSession();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribePost(id, setPost), [id]);
  useEffect(() => subscribeComments(id, setComments), [id]);

  const issues = draft ? checkText(draft) : [];

  const send = async () => {
    if (!draft.trim() || issues.length) return;
    setSending(true);
    setError(null);
    try {
      await addComment(id, { uid: user.uid, authorName: profile.displayName, text: draft });
      setDraft('');
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSending(false);
    }
  };

  if (post === undefined) return <ActivityIndicator style={{ marginTop: Spacing.six }} />;
  if (post === null) {
    return <EmptyState icon={Icons.feed} title="This post is not available" body="It may have been removed by a moderator." />;
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}>
      <FlatList
        data={comments}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<PostCard post={post} full />}
        renderItem={({ item }) => (
          <View style={styles.comment}>
            <Avatar name={item.authorName} size={30} />
            <View style={[styles.bubble, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.commentHead}>
                <ThemedText type="smallBold">{item.authorName}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {timeAgo(item.createdAt)}
                </ThemedText>
                <View style={{ flex: 1 }} />
                {item.authorId !== user.uid && <FlagButton compact target={{ kind: 'comment', postId: id, id: item.id }} />}
              </View>
              <ThemedText>{item.text}</ThemedText>
            </View>
          </View>
        )}
      />
      <SafeAreaView edges={['bottom']} style={[styles.composer, { borderColor: theme.border, backgroundColor: theme.background }]}>
        <ModerationNotice issues={issues} />
        {error && (
          <ThemedText type="small" style={{ color: theme.danger }}>
            {error}
          </ThemedText>
        )}
        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a reply…"
            placeholderTextColor={theme.textSecondary}
            multiline
            maxLength={1000}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />
          <Pressable accessibilityLabel="Send reply" onPress={send} disabled={sending || !draft.trim() || issues.length > 0}>
            {sending ? (
              <ActivityIndicator color={theme.tint} />
            ) : (
              <Icon name={Icons.send} size={32} color={draft.trim() && !issues.length ? theme.tint : theme.textSecondary} />
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  comment: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  bubble: { flex: 1, padding: Spacing.three - 4, borderRadius: Radius.md, gap: Spacing.half },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  composer: { borderTopWidth: StyleSheet.hairlineWidth, padding: Spacing.two, gap: Spacing.two },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
});
