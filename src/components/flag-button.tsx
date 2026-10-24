import { useState } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { FLAG_REASONS, flagContent, type FlagReason } from '@/lib/moderation-api';
import type { FlagTarget } from '@/lib/types';
import { useSession } from '@/providers/auth-provider';

export function FlagButton({ target, compact }: { target: FlagTarget; compact?: boolean }) {
  const theme = useTheme();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const send = async (reason: FlagReason) => {
    try {
      await flagContent(target, user.uid, reason);
      setDone('Thanks. A moderator will take a look.');
    } catch (e) {
      setDone(friendlyError(e));
    }
  };

  return (
    <>
      <Pressable
        accessibilityLabel="Flag"
        hitSlop={8}
        onPress={() => {
          setDone(null);
          setOpen(true);
        }}
        style={styles.trigger}>
        <Icon name={Icons.flag} size={compact ? 14 : 16} color={theme.textSecondary} />
        {!compact && (
          <ThemedText type="small" themeColor="textSecondary">
            Flag
          </ThemedText>
        )}
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="subtitle">{done ? 'Flag sent' : 'What is wrong with this?'}</ThemedText>
          {done ? (
            <ThemedText themeColor="textSecondary">{done}</ThemedText>
          ) : (
            FLAG_REASONS.map((r) => (
              <Pressable
                key={r.key}
                onPress={() => send(r.key)}
                style={({ pressed }) => [styles.option, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}>
                <ThemedText>{r.label}</ThemedText>
              </Pressable>
            ))
          )}
          <Pressable onPress={() => setOpen(false)} style={styles.cancel}>
            <ThemedText type="smallBold" style={{ color: theme.tint, fontSize: 16 }}>
              {done ? 'Close' : 'Cancel'}
            </ThemedText>
          </Pressable>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    padding: Spacing.four,
    gap: Spacing.two,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  option: { paddingVertical: Spacing.three, borderBottomWidth: StyleSheet.hairlineWidth },
  cancel: { alignItems: 'center', paddingVertical: Spacing.three },
});
