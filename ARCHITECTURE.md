# ARCHITECTURE.md — System Architecture & Database Schema

## 1. Directory Structure

```text
screenquest-app/
├── prisma/
│   ├── schema.prisma               # Database models
│   └── seed.ts                     # Seed 8 demo families + 7-day Grade 2-4 quizzes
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
