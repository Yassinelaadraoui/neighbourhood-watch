import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ReportRow } from '@/components/report-row';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Icons } from '@/components/ui/icon';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useReportsNear } from '@/hooks/use-reports-near';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES, CATEGORY_INFO, type Category } from '@/lib/categories';
import { friendlyError } from '@/lib/errors';
import { filterReports } from '@/lib/filters';
import { formatDistance } from '@/lib/format';
import { distanceMeters } from '@/lib/geo';
import { registerForPushNotifications } from '@/lib/notifications';
import { ALERT_RADIUS_OPTIONS_M, updateAlertSettings } from '@/lib/users';
import { useSession } from '@/providers/auth-provider';

export default function NearbyScreen() {
  const theme = useTheme();
  const { user, profile } = useSession();
  const home = useMemo(() => ({ lat: profile.homeLat, lng: profile.homeLng }), [profile.homeLat, profile.homeLng]);
  const { reports, loading } = useReportsNear(home, profile.alertRadiusM);
  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  const recent = useMemo(
    () =>
      filterReports(
        reports.filter((r) => r.source === 'resident'),
        new Set(profile.alertCategories),
        '7d',
      ).sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
    [reports, profile.alertCategories],
  );

  const save = (settings: Parameters<typeof updateAlertSettings>[1]) =>
    updateAlertSettings(user.uid, settings).catch((e) => setPushMessage(friendlyError(e)));

  const toggleCategory = (c: Category) => {
    const next = profile.alertCategories.includes(c)
      ? profile.alertCategories.filter((x) => x !== c)
      : [...profile.alertCategories, c];
    save({ alertCategories: next });
  };

  const enablePush = async () => {
    setRegistering(true);
    try {
      const ok = await registerForPushNotifications(user.uid);
      setPushMessage(ok ? 'Notifications are on for this device.' : 'Notifications are off. You can turn them on in Settings.');
    } catch (e) {
      setPushMessage(friendlyError(e));
    } finally {
      setRegistering(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="title">Nearby</ThemedText>
        <ThemedText themeColor="textSecondary">
          New reports within {formatDistance(profile.alertRadiusM)} of home in the last 7 days.
        </ThemedText>

        <Card>
          {loading ? (
            <ThemedText themeColor="textSecondary">Loading…</ThemedText>
          ) : recent.length === 0 ? (
            <EmptyState icon={Icons.check} title="All quiet" body="Nothing new has been reported near you this week." />
          ) : (
            recent.map((r) => <ReportRow key={r.id} report={r} distanceM={distanceMeters(home, r)} />)
          )}
        </Card>

        <ThemedText type="subtitle" style={{ marginTop: Spacing.three }}>
          Alert settings
        </ThemedText>
        <Card>
          <ThemedText type="smallBold">Alert me about new reports within</ThemedText>
          <View style={styles.wrap}>
            {ALERT_RADIUS_OPTIONS_M.map((m) => (
              <Chip
                key={m}
                label={formatDistance(m)}
                selected={profile.alertRadiusM === m}
                onPress={() => save({ alertRadiusM: m })}
              />
            ))}
          </View>
          <ThemedText type="smallBold" style={{ marginTop: Spacing.two }}>
            For these issues
          </ThemedText>
          <View style={styles.wrap}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={CATEGORY_INFO[c].shortLabel}
                icon={CATEGORY_INFO[c].icon}
                color={CATEGORY_INFO[c].color}
                selected={profile.alertCategories.includes(c)}
                onPress={() => toggleCategory(c)}
              />
            ))}
          </View>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold">Weekly digest</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                A Monday morning summary of what changed in your area.
              </ThemedText>
            </View>
            <Switch
              value={profile.digestEnabled}
              onValueChange={(v) => save({ digestEnabled: v })}
              trackColor={{ true: theme.tint }}
            />
          </View>
          <Button
            title={profile.pushTokens.length ? 'Re-register this device' : 'Turn on notifications'}
            variant={profile.pushTokens.length ? 'secondary' : 'primary'}
            icon={Icons.alerts}
            onPress={enablePush}
            loading={registering}
          />
          {pushMessage && (
            <ThemedText type="small" themeColor="textSecondary">
              {pushMessage}
            </ThemedText>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginVertical: Spacing.two },
});
