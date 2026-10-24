import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.8,
  allowsEditing: true,
  exif: false,
};

export function PhotoPicker({ uri, onChange }: { uri: string | null; onChange: (uri: string | null) => void }) {
  const theme = useTheme();

  const pick = async (source: 'camera' | 'library') => {
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', `Allow ${source === 'camera' ? 'camera' : 'photo'} access in Settings to add a photo.`);
      return;
    }
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
    if (!result.canceled && result.assets[0]) onChange(result.assets[0].uri);
  };

  if (uri) {
    return (
      <View style={styles.previewWrap}>
        <Image source={{ uri }} style={styles.preview} contentFit="cover" />
        <Pressable
          accessibilityLabel="Remove photo"
          onPress={() => onChange(null)}
          style={[styles.remove, { backgroundColor: theme.backgroundElement }]}>
          <Icon name={Icons.close} size={16} color={theme.text} />
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary">
          Faces and number plates are blurred automatically before anyone sees this photo.
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      {(['camera', 'library'] as const).map((source) => (
        <Pressable
          key={source}
          onPress={() => pick(source)}
          style={({ pressed }) => [
            styles.tile,
            { borderColor: theme.border, backgroundColor: theme.backgroundElement, opacity: pressed ? 0.8 : 1 },
          ]}>
          <Icon
            name={source === 'camera' ? Icons.camera : { ios: 'photo.on.rectangle', android: 'photo_library' }}
            size={22}
            color={theme.tint}
          />
          <ThemedText type="smallBold">{source === 'camera' ? 'Take photo' : 'Choose photo'}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.four,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  previewWrap: { gap: Spacing.two },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.md },
  remove: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
