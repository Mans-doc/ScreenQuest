
## 1. Interactive Quiz Engine (`QUIZ`)

- Grades 2, 3, and 4 each have a 7-day question bank (5 questions per day: 3 Math + 2 English vocabulary).
- Passing score: `>= 4 out of 5` correct answers.
- If the child scores `< 4`, they see friendly explanations and can retry immediately.
- Once passed, `status` automatically becomes `APPROVED`, `earnedMinutes` increases by `+20`, and the daily 4-digit passcode unlocks on screen.

## 2. Audio & Photo Capture (`READING_VOICE` & `DESK_PHOTO`)

- **Voice Recorder**: Uses browser `navigator.mediaDevices.getUserMedia({ audio: true })` to record up to 30 seconds. Stores temporary base64/blob until approved in `/admin`, then wipes media payload to protect child privacy.
- **Photo Capture**: Accepts camera snapshot or image file, resizes client-side to max 800px width, sends to `/admin` queue, and wipes image payload immediately upon approval.

## 3. Exact Telemetry & Decision Engine (`src/services/metrics.service.ts`)

- **TCR (Task Completion Rate)**:
  `approvedQuests / (activeFamilies * 3 * activeDays) * 100`
- **Novelty Decay Delta**:
  `TCR_Days_1_to_3 - TCR_Days_5_to_7` (Flags warning if drop-off > 15%).
- **PBR (Parental Bypass Rate)**:
  `daysWithParentBypass / totalLoggedFamilyDays * 100`
- **CFER (Conflict-Free Exit Rate)**:
  `calmEvenings / totalLoggedEvenings * 100`
- **Automated Verdict**:
  - `SUPPORTED (PERSEVERE)`: `TCR >= 60%` AND `PBR <= 15%` AND `CFER >= 70%`
  - `WEAKENED (PIVOT)`: `TCR < 40%` OR `CFER < 50%`
  - `MIXED (IMPROVE)`: Any intermediate combination.
