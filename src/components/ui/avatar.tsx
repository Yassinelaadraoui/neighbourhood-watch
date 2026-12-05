import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { initials } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.tintSoft }]}>
      <ThemedText type="smallBold" style={{ color: theme.tint, fontSize: size * 0.38 }}>
        {initials(name) || '?'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
});
