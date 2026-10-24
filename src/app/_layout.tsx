import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Colors } from '@/constants/theme';
import { handleNotificationTaps } from '@/lib/notifications';
import { AuthProvider, useAuth } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { initialising, user, profile, emailVerified } = useAuth();
  const signedIn = Boolean(user);
  const needsEmail = signedIn && !emailVerified;
  const needsNeighbourhood = signedIn && emailVerified && !profile?.verifiedAt;
  const ready = signedIn && emailVerified && Boolean(profile?.verifiedAt);

  useEffect(() => {
    if (!initialising) SplashScreen.hideAsync();
  }, [initialising]);

  useEffect(() => {
    if (ready) return handleNotificationTaps();
  }, [ready]);

  if (initialising) return null;

  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
      </Stack.Protected>

      <Stack.Protected guard={needsEmail}>
        <Stack.Screen name="verify-email" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={needsNeighbourhood}>
        <Stack.Screen name="neighbourhood" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="report/new" options={{ presentation: 'modal', title: 'Report an issue' }} />
        <Stack.Screen name="report/[id]" options={{ title: 'Issue' }} />
        <Stack.Screen name="post/new" options={{ presentation: 'modal', title: 'New post' }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
        <Stack.Screen name="moderation" options={{ title: 'Moderation queue' }} />
      </Stack.Protected>

      <Stack.Screen name="guidelines" options={{ presentation: 'modal', title: 'Community guidelines' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const theme = {
    ...base,
    colors: { ...base.colors, primary: colors.tint, background: colors.background, card: colors.background },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
