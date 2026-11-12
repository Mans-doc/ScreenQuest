
# PRD.md — Product Requirements Document (ScreenQuest Web/PWA Platform)

## 1. Core Value Proposition & User Roles

### Real-family access (current requirement)

- The first page offers Parent, Child, and Administrator entry points without listing families.
- Parents register/sign in with email and password, add children, and see only their own children's monitoring and settings.
- Parents connect each child's device using a single-use 15-minute pairing code. Children have a dedicated session and can access only their own quests, rewards, and timer.
- Administrators sign in separately and see all registered families, verification submissions, and telemetry.
- New families have no synthetic pilot history. The former eight demo families are removed by setup and never recreated.

ScreenQuest separates the **Buyer/Payer (Working Parent)** from the **End User (Child aged 7–10)** by acting as a neutral digital referee between 14:00 and 20:00.

### Role 1: Child App View (`/child/[familyCode]`)

- **Daily Quest Board**: Displays 3 interactive cards for the day:
  1. **Math & English Quiz (+20 min)**: Interactive 5-question multiple-choice quiz right inside the browser. Auto-graded immediately (passes at >= 4/5).
  2. **Reading Voice Summary (+20 min)**: Built-in voice recorder widget (MediaRecorder API) with a 30-second progress bar where the child summarizes 10 pages of a book.
  3. **Clean Desk Photo (+10 min)**: Built-in camera capture / photo uploader for submitting a photo of a clean study desk.
- **Unlock Vault & Active Timer**:
  - Once a quest is approved, the screen reveals the daily 4-digit OS Unlock Passcode in giant digits and starts an active visual countdown timer.
  - Plays an audio/visual alert 5 minutes before screen time expires.

### Role 2: Parent Dashboard (`/parent/[familyCode]`)

- **Onboarding & Passcode Rotation**: Allows parent to set up the child's grade (2–4), pre-test 3-day baseline conflict rate, and the 7-day rotation of 4-digit tablet passcodes.
- **Live Status**: Shows which quests the child completed today and how many minutes of screen time were earned.
- **Emergency Bypass Button**: A button labeled *"Unlock Without Quests (Busy/Call)"*. Clicking this reveals the code immediately but increments the **Parental Bypass Rate (PBR)** counter in the database to separate parental fatigue from child behavior.
- **Evening Check-in Modal (20:30)**: 2-click daily log asking:
  1. *"Did screen shutdown pass calmly today without tantrums/shouting lasting >2 minutes?"* (Yes / No)
  2. *"Did you bypass the system manually at any point today?"* (Yes / No)
- **Day 7 Subscription Pre-Order Card**: Built-in pricing card (1,000 KZT 2-week pilot extension / 3,500 KZT/month subscription commitment) to measure real Willingness to Pay (WTP) conversion.

### Role 3: Moderator & Telemetry Studio (`/admin`)

- **Verification Queue**: Live feed of pending voice notes and desk photos with `[Approve (+20m)]` and `[Ask to Redo]` buttons.
- **Experiment Telemetry Dashboard**: Real-time calculation and CSV export of:
  - **TCR (Task Completion Rate)**: `(Completed Quests / (Active Families * 3 * Days)) * 100%` (Target: >= 60%, plus Days 1–3 vs Days 5–7 comparison).
  - **PBR (Parental Bypass Rate)**: `(Bypassed Family-Days / Total Family-Days) * 100%` (Target: <= 15%).
  - **CFER (Conflict-Free Exit Rate)**: `(Calm Evenings / Total Logged Evenings) * 100%` (Target: >= 70%).
  - **WTP Conversion**: Percentage of parents clicking and confirming the Day 7 deposit/subscription offer.
