import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { Icon, Icons } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useAuth } from '@/providers/auth-provider';

export default function SignInScreen() {
  const theme = useTheme();
  const { signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await signIn(email, password);
    } catch (e) {
      setMessage({ text: friendlyError(e), error: true });
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email) {
      setMessage({ text: 'Enter your email above first.', error: true });
      return;
    }
    try {
      await resetPassword(email);
      setMessage({ text: 'Check your inbox for a reset link.', error: false });
    } catch (e) {
      setMessage({ text: friendlyError(e), error: true });
    }
  };

  return (
    <FormScreen safeTop>
      <View style={styles.hero}>
        <View style={[styles.logo, { backgroundColor: theme.tint }]}>
          <Icon name={Icons.shield} size={34} color={theme.textInverse} />
        </View>
        <ThemedText type="title">Neighbourhood</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          See what is happening on your streets, report issues and look out for each other.
        </ThemedText>
      </View>

      {!isFirebaseConfigured && (
        <ThemedText type="small" style={{ color: theme.warning }}>
          Firebase is not configured. Copy .env.example to .env and fill in your project keys.
        </ThemedText>
      )}

      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
      />
      {message && (
        <ThemedText type="small" style={{ color: message.error ? theme.danger : theme.success }}>
          {message.text}
        </ThemedText>
      )}
      <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
      <Button title="Forgot password?" variant="ghost" onPress={forgot} />
      <View style={styles.footer}>
        <ThemedText themeColor="textSecondary">New here?</ThemedText>
        <Link href="/sign-up" asChild>
          <ThemedText type="smallBold" style={{ color: theme.tint, fontSize: 16 }}>
            Create an account
          </ThemedText>
        </Link>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Spacing.two, marginTop: Spacing.six, marginBottom: Spacing.four },
  logo: { width: 72, height: 72, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.two },
});
