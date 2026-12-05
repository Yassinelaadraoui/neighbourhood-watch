import { router } from 'expo-router';
import { useState } from 'react';

import { ModerationNotice } from '@/components/moderation-notice';
import { PhotoPicker } from '@/components/photo-picker';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/lib/errors';
import { checkText } from '@/lib/moderation';
import { createPost } from '@/lib/posts';
import { uploadPhoto } from '@/lib/upload';
import { useSession } from '@/providers/auth-provider';

export default function NewPostScreen() {
  const theme = useTheme();
  const { user, profile } = useSession();
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const issues = text ? checkText(text) : [];

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const photoPath = photo ? await uploadPhoto(user.uid, photo) : null;
      await createPost({
        uid: user.uid,
        authorName: profile.displayName,
        area: profile.area,
        areaName: profile.areaName,
        text,
        photoPath,
      });
      router.back();
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <ThemedText themeColor="textSecondary">Visible to verified neighbours around {profile.areaName}.</ThemedText>
      <TextField
        placeholder="Lost cat, local recommendations, a street clean-up this Saturday…"
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        maxLength={1000}
      />
      <ModerationNotice issues={issues} />
      <PhotoPicker uri={photo} onChange={setPhoto} />
      {error && (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      )}
      <Button title="Post" onPress={submit} loading={busy} disabled={text.trim().length === 0 || issues.length > 0} />
    </FormScreen>
  );
}
