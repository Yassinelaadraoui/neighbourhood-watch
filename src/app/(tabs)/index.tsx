import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polygon, type Region } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryBadge, CategoryDot } from '@/components/category-badge';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/chip';
import { Icon, Icons } from '@/components/ui/icon';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { useReportsNear } from '@/hooks/use-reports-near';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES, CATEGORY_INFO, STATUS_LABEL, TIME_WINDOWS, type Category, type TimeWindowKey } from '@/lib/categories';
import { filterReports, heatWeight } from '@/lib/filters';
import { timeAgo } from '@/lib/format';
import { buildHeatGrid, heatColor } from '@/lib/geo';
import type { Report } from '@/lib/types';
import { useSession } from '@/providers/auth-provider';

const KM_PER_DEG_LAT = 111;
const PIN_ZOOM_DELTA = 0.015;

/** Snap the subscription centre and radius so panning a little does not re-query Firestore. */
function queryArea(region: Region) {
  const radiusKm = Math.min(8, Math.max(1, Math.ceil(region.latitudeDelta * KM_PER_DEG_LAT * 0.75)));
  const step = radiusKm / KM_PER_DEG_LAT / 2;
  return {
    center: {
      lat: Math.round(region.latitude / step) * step,
      lng: Math.round(region.longitude / step) * step,
    },
    radiusM: radiusKm * 1000 * 1.5,
  };
}

export default function MapScreen() {
  const theme = useTheme();
  const { profile } = useSession();
  const mapRef = useRef<MapView>(null);
  const home: Region = {
    latitude: profile.homeLat,
    longitude: profile.homeLng,
    latitudeDelta: 0.04,
    longitudeDelta: 0.04,
  };
  const [region, setRegion] = useState<Region>(home);
  const [categories, setCategories] = useState<Set<Category>>(new Set(CATEGORIES));
  const [timeWindow, setTimeWindow] = useState<TimeWindowKey>('3m');
  const [selected, setSelected] = useState<Report | null>(null);

  const area = queryArea(region);
  const { reports, loading, error } = useReportsNear(area.center, area.radiusM);
  const visible = useMemo(() => filterReports(reports, categories, timeWindow), [reports, categories, timeWindow]);
  const cells = useMemo(
    () =>
      buildHeatGrid(
        visible.map((r) => ({ lat: r.lat, lng: r.lng, weight: heatWeight(r) })),
        region.latitudeDelta,
      ),
    [visible, region.latitudeDelta],
  );
  const showPins = region.latitudeDelta < PIN_ZOOM_DELTA;

  const toggle = (c: Category) =>
    setCategories((prev) => {
      const next = new Set(prev);
      if (next.has(c) && next.size > 1) next.delete(c);
      else next.add(c);
      return next;
    });

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={home}
        showsUserLocation
        showsMyLocationButton={false}
        showsPointsOfInterests={false}
        onRegionChangeComplete={setRegion}
        onPress={() => setSelected(null)}>
        {cells.map((cell) => (
          <Polygon
            key={cell.key}
            coordinates={cell.coordinates}
            fillColor={heatColor(cell.intensity)}
            strokeWidth={0}
            tappable={false}
          />
        ))}
        {showPins &&
          visible.map((r) => (
            <Marker
              key={r.id}
              coordinate={{ latitude: r.lat, longitude: r.lng }}
              onPress={(e) => {
                e.stopPropagation();
                setSelected(r);
              }}
              tracksViewChanges={false}>
              <CategoryDot category={r.category} size={28} />
            </Marker>
          ))}
      </MapView>

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={CATEGORY_INFO[c].shortLabel}
              icon={CATEGORY_INFO[c].icon}
              color={CATEGORY_INFO[c].color}
              selected={categories.has(c)}
              onPress={() => toggle(c)}
            />
          ))}
        </ScrollView>
        <View style={[styles.segment, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          {TIME_WINDOWS.map((w) => (
            <Pressable
              key={w.key}
              onPress={() => setTimeWindow(w.key)}
              style={[styles.segmentItem, timeWindow === w.key && { backgroundColor: theme.tint }]}>
              <ThemedText type="smallBold" style={{ color: timeWindow === w.key ? theme.textInverse : theme.text, fontSize: 13 }}>
                {w.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
        <View style={[styles.legend, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {loading ? 'Loading…' : error ? 'Could not load reports' : `${visible.length} reports`}
          </ThemedText>
          <View style={styles.legendBar}>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <View key={t} style={[styles.legendStep, { backgroundColor: heatColor(t, 1) }]} />
            ))}
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            more issues
          </ThemedText>
        </View>
      </SafeAreaView>

      <View style={styles.bottom} pointerEvents="box-none">
        {selected ? (
          <Pressable
            onPress={() => router.push({ pathname: '/report/[id]', params: { id: selected.id } })}
            style={[styles.preview, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={{ flex: 1, gap: Spacing.one }}>
              <View style={styles.previewHead}>
                <CategoryBadge category={selected.category} compact />
                <ThemedText type="small" themeColor="textSecondary">
                  {STATUS_LABEL[selected.status]} · {timeAgo(selected.createdAt)}
                </ThemedText>
              </View>
              <ThemedText numberOfLines={2}>{selected.description || selected.streetName || 'No description'}</ThemedText>
              {selected.source === 'police_uk' && (
                <ThemedText type="small" themeColor="textSecondary">
                  From police.uk (approximate location)
                </ThemedText>
              )}
            </View>
            <Icon name={Icons.chevron} size={18} color={theme.textSecondary} />
          </Pressable>
        ) : (
          !showPins &&
          visible.length > 0 && (
            <View style={[styles.hint, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary">
                Zoom in to see individual reports
              </ThemedText>
            </View>
          )
        )}
        <View style={styles.actions}>
          <Pressable
            accessibilityLabel="Back to my neighbourhood"
            onPress={() => mapRef.current?.animateToRegion(home, 400)}
            style={[styles.roundButton, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <Icon name={Icons.location} size={20} color={theme.tint} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/report/new',
                params: { lat: String(region.latitude), lng: String(region.longitude) },
              })
            }
            style={({ pressed }) => [styles.fab, { backgroundColor: theme.tint, opacity: pressed ? 0.85 : 1 }]}>
            <Icon name={Icons.plus} size={20} color={theme.textInverse} />
            <ThemedText type="smallBold" style={{ color: theme.textInverse, fontSize: 16 }}>
              Report
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.12,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
};

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, gap: Spacing.two },
  chips: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  segment: {
    flexDirection: 'row',
    alignSelf: 'center',
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    ...shadow,
  },
  segmentItem: { paddingHorizontal: Spacing.three - 2, paddingVertical: Spacing.one + 2, borderRadius: Radius.pill },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    ...shadow,
  },
  legendBar: { flexDirection: 'row', borderRadius: 4, overflow: 'hidden' },
  legendStep: { width: 14, height: 8 },
  bottom: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: BottomTabInset + Spacing.three,
    gap: Spacing.three,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    ...shadow,
  },
  previewHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  hint: {
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    ...shadow,
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roundButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    ...shadow,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    height: 54,
    borderRadius: 27,
    ...shadow,
  },
});
