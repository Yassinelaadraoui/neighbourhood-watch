import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

export default function VerifyEmailScreen() {
  const theme = useTheme();
  const { user, refreshUser, resendVerification, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const check = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const verified = await refreshUser();
      if (!verified) setMessage('Not verified yet. Tap the link in the email, then try again.');
    } catch (e) {
      setMessage(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await resendVerification();
      setMessage('Sent. Check your inbox and spam folder.');
    } catch (e) {
      setMessage(friendlyError(e));
    }
  };

  return (
    <FormScreen safeTop>
      <View style={styles.hero}>
        <Icon name={{ ios: 'envelope.badge.fill', android: 'mark_email_unread' }} size={56} color={theme.tint} />
        <ThemedText type="subtitle">Check your email</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          We sent a verification link to {user?.email}. Verified accounts keep the neighbourhood free of fake profiles.
        </ThemedText>
      </View>
      {message && <ThemedText type="small">{message}</ThemedText>}
      <Button title="I have verified" onPress={check} loading={busy} />
      <Button title="Resend email" variant="secondary" onPress={resend} />
      <Button title="Use a different account" variant="ghost" onPress={signOut} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Spacing.three, marginTop: Spacing.six, marginBottom: Spacing.four },
});
