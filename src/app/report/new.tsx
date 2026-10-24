import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { CategoryDot } from '@/components/category-badge';
import { ModerationNotice } from '@/components/moderation-notice';
import { PhotoPicker } from '@/components/photo-picker';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES, CATEGORY_INFO, type Category } from '@/lib/categories';
import { friendlyError } from '@/lib/errors';
import { checkText } from '@/lib/moderation';
import { createReport } from '@/lib/reports';
import { uploadPhoto } from '@/lib/upload';
import { useSession } from '@/providers/auth-provider';

export default function NewReportScreen() {
  const theme = useTheme();
  const { user, profile } = useSession();
  const params = useLocalSearchParams<{ lat?: string; lng?: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [pin, setPin] = useState({
    latitude: params.lat ? Number(params.lat) : profile.homeLat,
    longitude: params.lng ? Number(params.lng) : profile.homeLng,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const issues = description ? checkText(description) : [];
  const canSubmit = category !== null && description.trim().length >= 5 && issues.length === 0;

  const submit = async () => {
    if (!category) return;
    setBusy(true);
    setError(null);
    try {
      const photoPath = photo ? await uploadPhoto(user.uid, photo) : null;
      const id = await createReport({
        uid: user.uid,
        authorName: profile.displayName,
        category,
        description,
        lat: pin.latitude,
        lng: pin.longitude,
        photoPath,
      });
      router.replace({ pathname: '/report/[id]', params: { id } });
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <ThemedText type="smallBold" themeColor="textSecondary">
        What kind of issue?
      </ThemedText>
      <View style={styles.grid}>
        {CATEGORIES.map((c) => {
          const active = category === c;
          return (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[
                styles.categoryTile,
                {
                  borderColor: active ? CATEGORY_INFO[c].color : theme.border,
                  backgroundColor: active ? `${CATEGORY_INFO[c].color}14` : theme.backgroundElement,
                },
              ]}>
              <CategoryDot category={c} size={32} />
              <ThemedText type="smallBold" style={{ textAlign: 'center' }}>
                {CATEGORY_INFO[c].label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {category && (
        <ThemedText type="small" themeColor="textSecondary">
          {CATEGORY_INFO[category].hint}
        </ThemedText>
      )}

      <ThemedText type="smallBold" themeColor="textSecondary">
        Where? Drag the pin or tap the map
      </ThemedText>
      <View style={[styles.map, { borderColor: theme.border }]}>
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={{ ...pin, latitudeDelta: 0.006, longitudeDelta: 0.006 }}
          showsUserLocation
          onPress={(e) => setPin(e.nativeEvent.coordinate)}>
          <Marker coordinate={pin} draggable onDragEnd={(e) => setPin(e.nativeEvent.coordinate)} />
        </MapView>
      </View>

      <TextField
        label="What's happening?"
        placeholder="Describe the issue, not the people involved."
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={1000}
      />
      <ModerationNotice issues={issues} />

      <ThemedText type="smallBold" themeColor="textSecondary">
        Photo (optional)
      </ThemedText>
      <PhotoPicker uri={photo} onChange={setPhoto} />

      {error && (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      )}
      <Button title="Post report" onPress={submit} loading={busy} disabled={!canSubmit} />
      <Link href="/guidelines" asChild>
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          Emergency? Call 999. Reports here are not monitored by the police. Read the guidelines.
        </ThemedText>
      </Link>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  categoryTile: {
    width: '31.5%',
    flexGrow: 1,
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  map: { height: 200, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1 },
});
