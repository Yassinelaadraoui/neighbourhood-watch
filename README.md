# Neighbourhood

A neighbourhood app for verified residents: a live heatmap of local issues (crime, antisocial behaviour, litter, potholes), a place to report them, and a feed to talk to the people on your streets.

Built with Expo (React Native, TypeScript, Expo Router) and Firebase (Auth, Firestore, Storage, Cloud Functions).

## What's in the MVP

| Feature | Where |
| --- | --- |
| Email sign-up with verification, password reset | `src/app/sign-in.tsx`, `sign-up.tsx`, `verify-email.tsx` |
| Neighbourhood check (one-time GPS check at home, rejects mocked or imprecise locations) | `src/app/neighbourhood.tsx` |
| Heatmap with category and time filters, pins when zoomed in | `src/app/(tabs)/index.tsx`, `src/lib/geo.ts` |
| Report an issue: category, pin on map, description, photo | `src/app/report/new.tsx` |
| Issue page: confirm ("I've seen this too"), status (open / being fixed / resolved), flag | `src/app/report/[id].tsx` |
| Neighbourhood feed with posts, photos and replies | `src/app/(tabs)/feed.tsx`, `src/app/post/*` |
| Nearby tab: reports within your alert radius, alert settings | `src/app/(tabs)/alerts.tsx` |
| Push alerts for new reports within each resident's radius | `functions/src/alerts.ts` |
| Weekly digest push, Mondays 08:00 UK time | `functions/src/digest.ts` |
| Moderation: blocks names, phone numbers, emails, plates and addresses; auto-hide after 3 flags; moderator queue | `src/lib/moderation.ts`, `functions/src/content.ts`, `src/app/moderation.tsx` |
| Faces and number plates blurred on every photo before it is published (Cloud Vision + sharp), EXIF/GPS stripped | `functions/src/photos.ts` |
| police.uk crime and ASB import for the launch town, checked weekly, imported when a new month appears | `functions/src/police-uk.ts` |

Out of scope for v1, per the plan: DMs, marketplace, ads and premium, council dashboard, live incident alerts, a single danger score, web app.

## How the data fits together

- `users/{uid}`: private profile. Home location is only readable by its owner and Cloud Functions.
- `reports/{id}`: resident reports and police.uk records (`source`). Each has a 10-character `geohash` for map queries and a 5-character `area` (about 5 km).
- `reports/{id}/confirmations/{uid}`: one per resident; a function keeps `confirmations` in sync.
- `posts/{id}` and `posts/{id}/comments/{id}`: the feed. A resident's feed covers their `area` cell and the 8 around it.
- `flags/{path_uid}`: one flag per resident per item.
- Photos upload to `uploads/{uid}/` (private), get blurred, and are published to `public/{uid}/`.

Security rules (`firestore.rules`, `storage.rules`) only let verified members write, stop people spoofing authors, counters or moderation state, and keep posts inside the author's own neighbourhood.

## Setup

1. **Firebase project.** Create one at console.firebase.google.com and upgrade it to the Blaze plan (Cloud Functions and the Vision API need billing; MVP usage should sit inside the free tiers).
   - Authentication: enable Email/Password.
   - Firestore: create the database in `europe-west2` (London).
   - Storage: create the default bucket.
   - In Google Cloud console, enable the **Cloud Vision API** for the same project.
2. **Web app config.** In Project settings, add a Web app and copy its config into `.env` (start from `.env.example`).
3. **Google Maps key (Android).** Create a key with the Maps SDK for Android enabled and put it in `GOOGLE_MAPS_ANDROID_API_KEY`. iOS uses Apple Maps.
4. **EAS.** Run `npx eas-cli@latest init` and put the project ID in `EAS_PROJECT_ID` (needed for push tokens).
5. **Launch town.** Copy `functions/.env.example` to `functions/.env` and set `LAUNCH_AREA` to `lat,lng,radiusKm`.
6. **Deploy the backend.**
   ```sh
   npm install && npm --prefix functions install
   npx firebase login
   npx firebase use --add          # pick your project
   npx firebase deploy --only firestore,storage,functions
   ```
7. **Make yourself a moderator.** In the Firestore console, open `users/<your uid>` and set `role` to `moderator`. Moderators see the moderation queue in the You tab.

## Running the app

```sh
npm install
npx expo start
```

Push notifications don't work in Expo Go, so use a development build to test them: `npx eas-cli@latest build --profile development` (or `npx expo run:android` / `npx expo run:ios` locally).

## Checks

```sh
npm run typecheck          # app types
npx expo lint              # app lint
npm test                   # app unit tests (geo, filters, moderation parity with the server)
npm run test:rules         # Firestore security rules against the emulator (needs Java)
npm --prefix functions test       # Cloud Functions unit tests
npm --prefix functions run build  # Cloud Functions types and build
```

## Known gaps before a public launch

- The neighbourhood check runs on the device. It rejects mocked and imprecise locations, but a determined person could still fake it. Firebase App Check and postcode or letter verification would harden it.
- No rate limiting on posts and reports yet. App Check plus a per-user counter in a function is the next step.
- Moderation rules are pattern-based. Add a text moderation model once there is real content to tune against.
- Weekly digest is push only; email needs a provider such as Resend or SendGrid.
- Data from data.police.uk is used under the Open Government Licence v3.0; the attribution is on the You tab.
