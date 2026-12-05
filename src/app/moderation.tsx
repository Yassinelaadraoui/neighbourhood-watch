import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { moderate, subscribeModerationQueue, type QueueItem } from '@/lib/moderation-api';

export default function ModerationScreen() {
  const theme = useTheme();
  const [items, setItems] = useState<QueueItem[]>([]);
  const [busyPath, setBusyPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeModerationQueue(setItems), []);

  const act = async (path: string, action: 'restore' | 'remove') => {
    setBusyPath(path);
    setError(null);
    try {
      await moderate(path, action);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusyPath(null);
    }
  };

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.path}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        error ? (
          <ThemedText type="small" style={{ color: theme.danger }}>
            {error}
          </ThemedText>
        ) : undefined
      }
      ListEmptyComponent={<EmptyState icon={Icons.check} title="Queue is empty" body="Nothing is waiting for review." />}
      renderItem={({ item }) => (
        <Card>
          <ThemedText type="small" themeColor="textSecondary">
            {item.kind.toUpperCase()} by {item.authorName} · {item.flagCount} flag{item.flagCount === 1 ? '' : 's'}
            {item.moderationReason ? ` · ${item.moderationReason}` : ''}
          </ThemedText>
          <ThemedText>{item.text}</ThemedText>
          {item.photoUrl && <Image source={{ uri: item.photoUrl }} style={styles.photo} />}
          <View style={styles.actions}>
            <Button
              title="Restore"
              variant="secondary"
              style={{ flex: 1 }}
              loading={busyPath === item.path}
              onPress={() => act(item.path, 'restore')}
            />
            <Button
              title="Remove"
              variant="danger"
              style={{ flex: 1 }}
              disabled={busyPath === item.path}
              onPress={() => act(item.path, 'remove')}
            />
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, gap: Spacing.three },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.md },
  actions: { flexDirection: 'row', gap: Spacing.two },
});
