import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CategoryDot } from '@/components/category-badge';
import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORY_INFO, STATUS_LABEL } from '@/lib/categories';
import { formatDistance, timeAgo } from '@/lib/format';
import type { Report } from '@/lib/types';

export function ReportRow({ report, distanceM }: { report: Report; distanceM: number }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/report/[id]', params: { id: report.id } })}
      style={({ pressed }) => [styles.row, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}>
      <CategoryDot category={report.category} size={36} />
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">{CATEGORY_INFO[report.category].label}</ThemedText>
        <ThemedText type="small" numberOfLines={1}>
          {report.description || report.streetName || report.policeCategory || ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {formatDistance(distanceM)} away · {timeAgo(report.createdAt)} · {STATUS_LABEL[report.status]}
          {report.confirmations > 0 ? ` · ${report.confirmations} confirmed` : ''}
        </ThemedText>
      </View>
      <Icon name={Icons.chevron} size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three - 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
