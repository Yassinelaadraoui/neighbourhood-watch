import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { FormScreen } from '@/components/ui/form-screen';
import { Spacing } from '@/constants/theme';
import { COMMUNITY_GUIDELINES } from '@/lib/moderation';

export default function GuidelinesScreen() {
  return (
    <FormScreen>
      <ThemedText themeColor="textSecondary">
        This app is for looking after shared spaces. It only works if everyone feels safe here, including the people being
        talked about.
      </ThemedText>
      <Card>
        {COMMUNITY_GUIDELINES.map((rule, i) => (
          <View key={rule} style={styles.row}>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.num}>
              {i + 1}
            </ThemedText>
            <ThemedText style={{ flex: 1 }}>{rule}</ThemedText>
          </View>
        ))}
      </Card>
      <ThemedText type="small" themeColor="textSecondary">
        Posts that break these rules are hidden automatically or after three neighbours flag them, and are reviewed by a
        moderator.
      </ThemedText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.one },
  num: { width: 18, lineHeight: 24 },
});
