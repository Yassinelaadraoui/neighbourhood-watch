import { Link } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

export default function SignUpScreen() {
  const theme = useTheme();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = name.trim().length >= 2 && email.includes('@') && password.length >= 8 && agreed;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signUp(name, email, password);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <ThemedText themeColor="textSecondary">
        Use your real first name and last initial. Neighbours trust people they can recognise.
      </ThemedText>
      <TextField label="Name" placeholder="e.g. Sam K." value={name} onChangeText={setName} autoComplete="name" />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextField
        label="Password"
        placeholder="At least 8 characters"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
      />
      <Button
        variant={agreed ? 'primary' : 'secondary'}
        icon={agreed ? { ios: 'checkmark.square.fill', android: 'check_box' } : { ios: 'square', android: 'check_box_outline_blank' }}
        title="I agree to the community guidelines"
        onPress={() => setAgreed((v) => !v)}
      />
      <Link href="/guidelines" asChild>
        <ThemedText type="smallBold" style={{ color: theme.tint, textAlign: 'center' }}>
          Read the guidelines
        </ThemedText>
      </Link>
      {error && (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      )}
      <Button title="Create account" onPress={submit} loading={busy} disabled={!valid} />
    </FormScreen>
  );
}
