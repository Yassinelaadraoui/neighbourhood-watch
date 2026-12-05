import type { ConfigContext, ExpoConfig } from 'expo/config';

// Static config lives in app.json; this adds values that come from the environment.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  plugins: [
    ...(config.plugins ?? []),
    [
      'react-native-maps',
      {
        // Android needs a Google Maps key; iOS uses Apple Maps unless a key is given.
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY,
      },
    ],
  ],
  extra: {
    ...config.extra,
    eas: { projectId: process.env.EAS_PROJECT_ID },
  },
});
