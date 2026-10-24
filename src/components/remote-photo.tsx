import { Image } from 'expo-image';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Shows the blurred photo, or a placeholder while the blur function is still processing it. */
export function RemotePhoto({ photoPath, photoUrl }: { photoPath: string | null; photoUrl: string | null }) {
  const theme = useTheme();
  if (photoUrl) {
    return <Image source={{ uri: photoUrl }} style={styles.photo} contentFit="cover" transition={200} />;
  }
  if (!photoPath) return null;
  return (
    <View style={[styles.photo, styles.pending, { backgroundColor: theme.backgroundSelected }]}>
      <ActivityIndicator color={theme.textSecondary} />
      <ThemedText type="small" themeColor="textSecondary">
        Blurring faces and plates…
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.md },
  pending: { alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
});
