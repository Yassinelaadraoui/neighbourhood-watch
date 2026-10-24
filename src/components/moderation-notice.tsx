import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ModerationIssue } from '@/lib/moderation';

/** Explains why a post can't be sent yet, before the server would hide it. */
export function ModerationNotice({ issues }: { issues: ModerationIssue[] }) {
  const theme = useTheme();
  const shown = issues.filter((i) => i.code !== 'empty');
  if (shown.length === 0) return null;
  return (
    <View style={[styles.box, { backgroundColor: theme.dangerSoft }]}>
      {shown.map((issue) => (
        <ThemedText key={issue.code} type="small" style={{ color: theme.danger }}>
          {issue.message}
        </ThemedText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: Spacing.three, borderRadius: Radius.md, gap: Spacing.one },
});
