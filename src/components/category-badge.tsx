import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { CATEGORY_INFO, type Category } from '@/lib/categories';

export function CategoryBadge({ category, compact }: { category: Category; compact?: boolean }) {
  const info = CATEGORY_INFO[category];
  return (
    <View style={[styles.badge, { backgroundColor: `${info.color}1F` }]}>
      <Icon name={info.icon} size={14} color={info.color} />
      <ThemedText type="smallBold" style={{ color: info.color, fontSize: 13 }}>
        {compact ? info.shortLabel : info.label}
      </ThemedText>
    </View>
  );
}

export function CategoryDot({ category, size = 30 }: { category: Category; size?: number }) {
  const info = CATEGORY_INFO[category];
  return (
    <View style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: info.color }]}>
      <Icon name={info.icon} size={size * 0.55} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half + 1,
    borderRadius: Radius.pill,
  },
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
