import * as Location from 'expo-location';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Circle } from 'react-native-maps';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { createProfile, setHomeNeighbourhood } from '@/lib/users';
import { useAuth } from '@/providers/auth-provider';

type Found = { lat: number; lng: number; areaName: string; accuracy: number };

const MAX_ACCURACY_M = 200;

export default function NeighbourhoodScreen() {
  const theme = useTheme();
  const { user, profile, signOut } = useAuth();
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = async () => {
    setBusy(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('We need your location once to confirm you live here. It is never shown to other people.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (pos.mocked) {
        setError('Your device reported a simulated location. Turn off mock locations and try again.');
        return;
      }
      const accuracy = pos.coords.accuracy ?? MAX_ACCURACY_M;
      if (accuracy > MAX_ACCURACY_M) {
        setError('Your location is not precise enough yet. Step outside or near a window and try again.');
        return;
      }
      const [place] = await Location.reverseGeocodeAsync(pos.coords).catch(() => []);
      const areaName = place?.district || place?.subregion || place?.city || 'Your neighbourhood';
      setFound({ lat: pos.coords.latitude, lng: pos.coords.longitude, areaName, accuracy });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!user || !found) return;
    setBusy(true);
    try {
      if (!profile) await createProfile(user.uid, user.displayName ?? 'Neighbour');
      await setHomeNeighbourhood(user.uid, found.lat, found.lng, found.areaName);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <FormScreen safeTop>
      <View style={styles.hero}>
        <Icon name={Icons.pin} size={52} color={theme.tint} />
        <ThemedText type="subtitle">Join your neighbourhood</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          Do this from home. We check your location once so that everyone in your area is a real neighbour. Your exact
          address is never shown.
        </ThemedText>
      </View>

      {found && (
        <View style={[styles.mapWrap, { borderColor: theme.border }]}>
          <MapView
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            initialRegion={{ latitude: found.lat, longitude: found.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }}>
            <Circle
              center={{ latitude: found.lat, longitude: found.lng }}
              radius={600}
              fillColor={`${theme.tint}33`}
              strokeColor={theme.tint}
            />
          </MapView>
          <View style={[styles.mapLabel, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="smallBold">{found.areaName}</ThemedText>
          </View>
        </View>
      )}

      {error && (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      )}

      {found ? (
        <>
          <Button title={`Yes, I live in ${found.areaName}`} onPress={confirm} loading={busy} />
          <Button title="Check again" variant="secondary" onPress={locate} disabled={busy} />
        </>
      ) : (
        <Button title="Use my current location" icon={Icons.location} onPress={locate} loading={busy} />
      )}
      <Button title="Sign out" variant="ghost" onPress={signOut} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Spacing.three, marginTop: Spacing.five, marginBottom: Spacing.two },
  mapWrap: { height: 220, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1 },
  mapLabel: {
    position: 'absolute',
    left: Spacing.three,
    bottom: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
});
