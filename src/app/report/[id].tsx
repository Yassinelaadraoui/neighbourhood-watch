import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { CategoryBadge, CategoryDot } from '@/components/category-badge';
import { FlagButton } from '@/components/flag-button';
import { RemotePhoto } from '@/components/remote-photo';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FormScreen } from '@/components/ui/form-screen';
import { Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { REPORT_STATUSES, STATUS_LABEL, type ReportStatus } from '@/lib/categories';
import { friendlyError } from '@/lib/errors';
import { formatDistance, timeAgo } from '@/lib/format';
import { distanceMeters } from '@/lib/geo';
import { confirmReport, hasConfirmed, setReportStatus, subscribeReport } from '@/lib/reports';
import type { Report } from '@/lib/types';
import { useSession } from '@/providers/auth-provider';

export default function ReportScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile } = useSession();
  const [report, setReport] = useState<Report | null | undefined>(undefined);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeReport(id, setReport), [id]);
  useEffect(() => {
    hasConfirmed(id, user.uid).then(setConfirmed, () => {});
  }, [id, user.uid]);

  if (report === undefined) {
    return <ActivityIndicator style={{ marginTop: Spacing.six }} />;
  }
  if (report === null) {
    return <EmptyState icon={Icons.flag} title="This report is not available" body="It may have been removed by a moderator." />;
  }

  const isAuthor = report.authorId === user.uid;
  const canSetStatus = report.source === 'resident' && (isAuthor || profile.role === 'moderator');
  const distance = distanceMeters({ lat: profile.homeLat, lng: profile.homeLng }, report);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await confirmReport(report.id, user.uid);
      setConfirmed(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (status: ReportStatus) => {
    try {
      await setReportStatus(report.id, status);
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  return (
    <FormScreen>
      <Stack.Screen options={{ title: STATUS_LABEL[report.status] }} />
      <View style={styles.head}>
        <CategoryBadge category={report.category} />
        <ThemedText type="small" themeColor="textSecondary">
          {timeAgo(report.createdAt)} · {formatDistance(distance)} from home
        </ThemedText>
      </View>

      <RemotePhoto photoPath={report.photoPath} photoUrl={report.photoUrl} />

      <ThemedText style={{ fontSize: 18, lineHeight: 26 }}>
        {report.description || (report.policeCategory ? `Police recorded: ${report.policeCategory}` : 'No description')}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {report.source === 'police_uk'
          ? `From police.uk${report.streetName ? `, ${report.streetName}` : ''}. Locations are approximate to protect privacy.`
          : `Reported by ${report.authorName}`}
      </ThemedText>

      <View style={[styles.map, { borderColor: theme.border }]}>
        <MapView
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          initialRegion={{ latitude: report.lat, longitude: report.lng, latitudeDelta: 0.005, longitudeDelta: 0.005 }}>
          <Marker coordinate={{ latitude: report.lat, longitude: report.lng }}>
            <CategoryDot category={report.category} />
          </Marker>
        </MapView>
      </View>

      {report.source === 'resident' && (
        <Card>
          <ThemedText type="smallBold">
            {report.confirmations === 0
              ? 'No one has confirmed this yet'
              : `${report.confirmations} neighbour${report.confirmations === 1 ? '' : 's'} confirmed this`}
          </ThemedText>
          {!isAuthor && (
            <Button
              title={confirmed ? 'You confirmed this' : 'I have seen this too'}
              icon={Icons.thumbsUp}
              variant={confirmed ? 'secondary' : 'primary'}
              disabled={confirmed || report.status === 'resolved'}
              loading={busy}
              onPress={confirm}
            />
          )}
        </Card>
      )}

      {canSetStatus && (
        <Card>
          <ThemedText type="smallBold">Status</ThemedText>
          <View style={[styles.segment, { backgroundColor: theme.backgroundSelected }]}>
            {REPORT_STATUSES.map((s) => (
              <Pressable
                key={s}
                onPress={() => changeStatus(s)}
                style={[styles.segmentItem, report.status === s && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold" style={{ color: report.status === s ? theme.tint : theme.textSecondary }}>
                  {STATUS_LABEL[s]}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </Card>
      )}

      {error && (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      )}

      {!isAuthor && report.source === 'resident' && (
        <View style={{ alignItems: 'center' }}>
          <FlagButton target={{ kind: 'report', id: report.id }} />
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  map: { height: 160, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1 },
  segment: { flexDirection: 'row', borderRadius: Radius.md, padding: 3 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: Radius.sm },
});
