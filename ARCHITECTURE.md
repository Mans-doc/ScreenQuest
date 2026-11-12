# ARCHITECTURE.md — System Architecture & Database Schema

## Implementation additions

All four specified models and fields are retained. Additional fields provide durable behavior: `Family.parentCode` separates parent and child access; `wtpPlan` and `wtpCommittedAt` preserve explicit intent; `DailyPasscode.sessionEndsAt` persists countdowns; `DailyLog.checkedInAt` distinguishes bypass events from completed evening check-ins. Compound uniqueness prevents duplicate daily rewards, codes, and logs. SQLite-compatible status/type strings are validated at the API boundary.

The grade-specific question bank lives in `src/services/quiz.service.ts` (seven sets of five questions for each of Grades 2–4). Answers are kept server-side until grading. Pilot days advance manually through parent settings.

## Real-family onboarding and authorization

The home page has three role choices and exposes no family directory. `ParentAccount` holds a normalized unique email, name, and salted scrypt password hash. Each `Family` now represents one child profile owned by `parentId`; one parent can own multiple children. New profiles start at Day 1 with no submissions or observations. `seed.ts` removes only the eight exact legacy demo fixtures and creates no fake families.

`AuthSession` stores SHA-256 hashes of random 256-bit session tokens in HTTP-only cookies. A new login revokes and clears other role sessions in that browser, so pairing a child does not leave a parent's dashboard accessible. Parent and child sessions last 30 days; administrator sessions last eight hours. Expiry, role, and ownership are checked for both server-rendered pages and APIs. Knowing a child or parent URL grants no access. Administrator reads can span all registered families; parent actions require the owning parent's session, while quest submissions require the paired child's session.

Parents add a child and receive an eight-character random hexadecimal pairing code, valid for 15 minutes. Only its SHA-256 hash is stored. Pairing atomically consumes the code and establishes a child-only session. Parents can generate another code or revoke every child-device session and outstanding code. Pairing, parent authentication, and administrator authentication have SQLite-backed attempt limits (`AuthAttempt`).

The administrator password comes exclusively from `ADMIN_PASSWORD`. Setup generates a private value in `.env` if missing; the former shared demo password and signed-cookie format are no longer supported. Authentication uses the same origin check as other mutations. Private API responses are not cached, and the service worker never caches family data.

## Expo Go client

### Native parental control (current product direction)

All three roles now have native screens. No mobile role opens a browser; the backend remains Next.js API + SQLite. Production app control requires a development/store binary, not Expo Go. Native integration and build prerequisites are documented in `mobile/NATIVE_SETUP.md`; physical enforcement has not been validated and signed binaries have not been produced.

Family-level controls choose an enabled flag, repeatable task, validation mode (`QUIZ` for automatic grading or `PARENT_REVIEW`), reward, and revision. `ChildDevice` contains the child's consented app inventory, platform-specific selections, last reported enforcement status, revision acknowledgment, and a hashed read-only policy token. `ParentTaskAttempt` records every review/quiz result. Rewards are repeatable and no longer capped at 50 accumulated minutes; per-quest limits and duplicate protection remain enforced. With controls enabled, legacy quests cannot bypass the parent's chosen task.

Android uses UsageStats + overlay + a visible foreground service. Its native service reads the server deadline and device policy every 15 seconds, using a device-scoped token that cannot modify rules or access media/accounts. Selected apps re-block at the absolute deadline; other apps stay available. System settings, dialer, and ScreenQuest are excluded. The implementation is regular app control, not Device Owner/MDM, and does not prevent revoking permissions or uninstalling.

iOS uses child Family Controls authorization, the parent's FamilyActivityPicker, ManagedSettings shields, and a DeviceActivityMonitor extension. Apple Family Sharing and entitlements/signing are required. iOS policy updates are currently synchronized only in foreground; background remote removal after force-quit is not implemented. No Apple Developer account is available in this environment, so iOS installation and native validation remain blocked. Android prebuild succeeds; native APK compilation is blocked by JVM 8 and the missing SDK/toolchain.

`mobile/` is a separate Expo SDK 58 / React Native project for Android and iOS in Expo Go. Its dependency tree is isolated from Next.js, and root TypeScript compilation excludes this directory. `shared/mobile-api.ts` contains portable response contracts; the native bundle never imports Prisma, Next, or server secrets.

The parent and child native screens use the same API, family ownership rules, quiz grading, reviews, timer deadlines, and database as the web app. `GET /api/me` restores the authenticated role and returns only that parent's children or the paired child's profile. `GET /api/health` is a public connection check without private data.

Expo requests send `X-ScreenQuest-Client: expo`. Successful authentication returns an opaque session token in a no-store JSON response instead of browser cookies. The app stores the token with Expo SecureStore, bound to the chosen server origin, and sends it as `Authorization: Bearer ...`. The existing AuthSession table stores only its hash. A supplied invalid/wrong-role bearer never falls back to browser cookies. Logout and child-device revocation invalidate both browser and mobile sessions. Browser origin validation stays enabled.

The client polls while foregrounded every five seconds and refreshes when returning from the background. Audio uses expo-audio with a native 30-second stop; camera/gallery photos are resized to max 800px width and converted to JPEG with expo-image-manipulator. Owned temporary recordings/resized images are cleaned up on leaving the capture screen. Originals selected from the photo library are never deleted. Server media is still wiped on review. Timer math uses server deadlines; five-minute warnings use a bundled chime, haptics, and an on-screen message while the app is active.

Expo Metro runs separately from the Next server. LAN development infers the API host from Metro's host with port 3000; connection settings or `EXPO_PUBLIC_API_URL` override it. Public deployment uses an HTTPS API. Expo Go provides native permissions during local tests; publishing signed store binaries is a separate workflow.

## 1. Directory Structure

```text
screenquest-app/
├── prisma/
│   ├── schema.prisma               # Database models
│   └── seed.ts                     # Targeted cleanup of legacy demos; creates no families
├── src/
│   ├── app/
│   │   ├── page.tsx                # Landing & Role Selector (Child / Parent / Admin)
│   │   ├── child/[code]/page.tsx   # Gamified Child Tablet Portal
│   │   ├── parent/[code]/page.tsx  # Parent Control & Evening Check-in Dashboard
│   │   ├── admin/page.tsx          # Moderator Review Queue & Lean Metrics Studio
│   │   └── api/
│   │       ├── quests/route.ts     # Submit quiz, audio, photo
│   │       ├── verify/route.ts     # Approve/reject submissions
│   │       ├── bypass/route.ts     # Log parental bypass event
│   │       ├── checkin/route.ts    # Log 20:30 evening conflict check-in
│   │       └── metrics/route.ts    # JSON + CSV export of TCR, PBR, CFER, WTP
│   ├── components/
│   │   ├── child/                  # QuizModal, VoiceRecorder, PhotoUploader, ScreenTimer
│   │   ├── parent/                 # PasscodeManager, BypassButton, EveningCheckinCard, WtpOfferModal
│   │   └── admin/                  # ReviewQueue, MetricsCards, CohortTable
│   ├── services/
│   │   ├── quiz.service.ts         # Pure functions for grading quizzes
│   │   ├── session.service.ts      # Passcode unlocking & timer math
│   │   └── metrics.service.ts      # Pure functions for TCR, PBR, CFER & Decision Rule verdict
│   └── __tests__/
│       └── metrics.test.ts         # Vitest unit test suite


```



## Prisma Database Schema (`prisma/schema.prisma`)

* **`Family`** :`id`,`code` (unique invite code),`parentName`,`childName`,`childGrade` (2..4),`baselineConflictsPerWeek`,`currentDay` (1..7),`wtpCommitted` (boolean),`createdAt`
* **`DailyPasscode`** :`id`,`familyId`,`dayNumber` (1..7),`passcode` (4 digits),`earnedMinutes` (int),`unlockedAt` (DateTime?)
* **`QuestSubmission`** :`id`,`familyId`,`dayNumber` (1..7),`type` (`QUIZ` | `READING_VOICE` | `DESK_PHOTO`),`status` (`PENDING` | `APPROVED` | `REJECTED`),`score` (int?),`mediaDataUrl` (text?, cleared on verify),`rewardMinutes` (int),`submittedAt`,`verifiedAt`
* **`DailyLog`** :`id`,`familyId`,`dayNumber` (1..7),`conflictFreeExit` (boolean),`parentBypassed` (boolean),`notes` (string?),`loggedAt`
