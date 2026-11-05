# ScreenQuest — Full-Stack Web/PWA Platform

ScreenQuest is a Progressive Web Application (Next.js 14 App Router + TypeScript + Tailwind CSS + Prisma/SQLite + Vitest) designed for children aged 7–10 (Grades 2–4) and their working parents in Almaty (`Asia/Almaty`, UTC+5). It replaces evening screen-time battles with a neutral digital referee between 14:00 and 20:00.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client, push SQLite schema (file:./dev.db), and seed 8 pilot families
npm run db:setup

# 3. Run Vitest unit test suite
npm test

# 4. Start development server
npm run dev
```

## Dedicated Role Portals

- **Unified Launcher (`/`)**: Overview of the 8 seeded pilot families (`ASEL01`, `NURL02`, `MADI03`, `YERL04`, `DINA05`, `AIGE06`, `DAUR07`, `SAUL08`) and live Lean Startup telemetry summary.
- **Child Tablet Portal (`/child/[code]`)**: Gamified, high-contrast quest board with the 4-Digit Passcode Vault, live countdown timer (with 5-minute warning chime), auto-graded 5-question Math & English Quiz (`>= 4/5`), 30-second Reading Voice Recorder (`MediaRecorder` API + desktop demo fallback), Clean Desk Photo Uploader, and 5-second real-time polling.
- **Parent Dashboard (`/parent/[code]`)**: Executive mobile-first view with Today's quest progress, 7-Day OS Passcode Rotation table, one-tap **Emergency Unlock (Bypass Rules)** button (which logs `parentBypassed = true` to PBR), Daily 20:30 Evening Check-in card (CFER & PBR), and Day 7 Subscription / Deposit Commitment card (`1,000 KZT` 2-week deposit / `3,500 KZT/month` plan).
- **Moderator & Telemetry Studio (`/admin`)**: Live Verification Queue with one-click `[Approve (+20m)]` and `[Ask to Redo]` buttons (automatically wiping raw child media blobs upon verification for privacy) + real-time TCR, PBR, CFER, Novelty Decay (Days 1–3 vs. Days 5–7), Automated Decision Verdict (`SUPPORTED`, `MIXED`, `WEAKENED`), and CSV export.
