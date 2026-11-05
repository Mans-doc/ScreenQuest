
# AGENTS.md — AI Coding Agent Guidelines for ScreenQuest Software

## 1. Project Overview

ScreenQuest is a full-stack Progressive Web Application (PWA) designed for children aged 7–10 and their working parents (aged 30–42). It replaces punitive screen blockers with an interactive task-to-screen-time exchange platform.

## 2. Tech Stack & Tooling

- **Framework**: Next.js 14+ (App Router), TypeScript (strict mode).
- **Styling & UI**: Tailwind CSS + shadcn/ui + Lucide Icons + Framer Motion (for kid-friendly reward animations).
- **Database & ORM**: PostgreSQL + Prisma ORM (or SQLite for zero-config local dev).
- **State & Real-Time**: React Server Actions / API Routes + polling or Server-Sent Events (SSE) for instant unlock code delivery when a quest is approved.
- **Media Capture**: Browser MediaRecorder API (for 30-second reading voice summaries) and HTML5 Camera/File input (for desk photos).
- **Testing**: Vitest for unit/integration testing of business logic, quiz auto-grading, and metrics calculation.

## 3. UI/UX Standards per Role

- **Child Interface (`/child`)**: Gamified, high-contrast, large touch targets for tablets, zero clutter, big visual countdown timer, playful confetti animation upon unlocking screen time.
- **Parent Interface (`/parent`)**: Clean, executive dashboard showing today's completed quests, earned minutes, one-tap manual override ("Emergency Unlock" which logs a Parental Bypass event), and the 20:30 evening check-in modal.
- **Moderator/Admin Studio (`/admin`)**: Fast review queue for pending voice/photo quests plus live Lean Startup telemetry dashboard (TCR, PBR, CFER, Day 1–3 vs. Day 5–7 retention).

## 4. Engineering Rules

- Keep business logic inside `src/services/` (pure TypeScript functions) so it can be 100% unit-tested with Vitest independently of Next.js UI components.
- Privacy by design: auto-delete uploaded child audio/photo blobs after verification; never expose unauthenticated media URLs.
- All timestamps must be handled in UTC and formatted in `Asia/Almaty` (UTC+5).
