# ScreenQuest

A native Android and iPhone app with dedicated parent, child, and administrator portals. All portals run inside the app without opening a browser. The mobile client uses React Native and an Expo development build; the API uses Next.js, TypeScript, and Prisma/SQLite. Tests run with Vitest. The interface uses SVG icons without emoji.

## Implementation status

Implemented features include accounts and role-based access, child pairing, quests, photo/audio submissions, persistent timers, a native administrator portal, and app restriction settings. The code also includes recurring automatically graded quizzes, custom tasks approved by parents, Android/iOS native integrations, and Android background policy synchronization.

**No installable APK or IPA has been produced yet.** Android prebuild and JavaScript bundle exports pass, but APK compilation is blocked in the current development environment: Java 8 is installed, Gradle requires Java 17 or later, and the Android SDK is not configured. iPhone installation requires an Apple Developer account, which is not yet available for this project. Actual app blocking remains unverified until native builds are installed and tested on physical devices.

See **[mobile/NATIVE_SETUP.md](mobile/NATIVE_SETUP.md)** for native build instructions, platform limitations, and the current limits of iOS background synchronization. The detailed mobile guides are currently in Russian.

## Run the API server

Requires Node.js 22 or later. On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`.

```sh
npm install
npm run setup
npm run dev
```

The server listens on port 3000. Setup creates `.env`, initializes SQLite, and generates a private `ADMIN_PASSWORD` if one has not been configured. Existing real families are preserved; no demo families are created. On Windows, stop the server before running Prisma generation or setup to prevent a running Node process from locking the Prisma engine DLL.

## Run the mobile app

After preparing and installing an Android or iOS development build using the native setup guide:

```sh
npm run mobile:install
npm run mobile
```

The launcher always selects the project in `mobile/`. Open the installed ScreenQuest development client on your phone to connect to Metro. To preview the interface in Expo Go, run `npm run mobile -- --go`. OS-level app blocking is unavailable in Expo Go and is not simulated. To clear Metro's cache, append `--clear`, for example `npm run mobile -- --go --clear`.

The client infers the API host from Metro's address and uses port 3000. You can enter your computer's LAN address in the app's connection settings. A public API must use HTTPS; configure its address through `EXPO_PUBLIC_API_URL` in `mobile/.env`. Administrator credentials and database access remain on the server.

## Family workflow

1. A parent registers with an email and password, adds a child, and shares a one-time pairing code.
2. The child connects their phone. Their session grants access only to their own quests.
3. The parent selects apps in the games and social apps section, then configures a task and a time reward.
4. The server automatically passes a quiz at a score of at least 4/5. Custom tasks require parent approval. Tasks become available again after each reward expires, until the parent disables the rule.
5. An administrator signs in inside the app using the server-configured password, reviews photo/audio submissions, and monitors families and metrics.

Restrictions target selected apps. Settings, the dialer, and ScreenQuest remain available. Standard Android app control does not prevent uninstalling the app or revoking its system permissions. iPhone control requires Apple Family Sharing; an Android parent device cannot select apps on a child's iPhone. Remote iOS rule changes currently synchronize when the child opens ScreenQuest or brings it back to the foreground.

## Validation and data handling

```sh
npm test
npm run mobile:typecheck
npm run mobile:export
npm run build
# With the API server running:
npm run test:mobile-api
npm run test:smoke
npx tsx scripts/smoke-controls.ts
```

API checks create and remove their own temporary test accounts. Sessions are stored on the device with SecureStore; the server stores only token hashes. Passwords are hashed with scrypt. Parents can access only their own children; administrators can view all registered families. Raw photo/audio submissions are available only to administrators and are deleted after review. Timestamps are stored in UTC and displayed in `Asia/Almaty`.

Timer deadlines are persisted in the database and native module. Android policy changes synchronize through a background service; iOS has the foreground synchronization limit described above. Physical-device validation is still required. See [mobile/README.md](mobile/README.md) for more client details.
