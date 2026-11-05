import { PrismaClient } from "@prisma/client";
import { QUESTION_BANK } from "../src/data/questionBank";

const prisma = new PrismaClient();

// Minimal valid WAV header (1-second gentle tone) as Base64 for realistic playable demo voice note
const DEMO_AUDIO_DATA_URL =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

const DEMO_DESK_SVG_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#f8fafc"/>
      <rect x="40" y="220" width="560" height="24" rx="6" fill="#b45309"/>
      <rect x="80" y="244" width="24" height="136" fill="#78350f"/>
      <rect x="536" y="244" width="24" height="136" fill="#78350f"/>
      <rect x="110" y="165" width="110" height="55" rx="4" fill="#3b82f6"/>
      <rect x="115" y="150" width="100" height="15" rx="3" fill="#10b981"/>
      <rect x="270" y="130" width="130" height="80" rx="8" fill="#1e293b"/>
      <rect x="320" y="210" width="30" height="10" fill="#475569"/>
      <circle cx="485" cy="190" r="28" fill="#fde047"/>
      <text x="320" y="65" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#0f172a">Clean Study Desk — Books Stacked &amp; Organized</text>
      <text x="320" y="95" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#475569">Submitted from Almaty Child Tablet Portal</text>
    </svg>`
  );

interface SeedFamilyConfig {
  code: string;
  parentName: string;
  childName: string;
  childGrade: number;
  baselineConflictsPerWeek: number;
  currentDay: number;
  wtpCommitted: boolean;
  wtpPlan: string | null;
  passcodes: string[];
  dayQuests: Record<
    number,
    Array<{
      type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO";
      status: "APPROVED" | "PENDING" | "REJECTED";
      score?: number;
      rewardMinutes: number;
      notes?: string;
      includeMedia?: boolean;
    }>
  >;
  dayLogs: Record<
    number,
    { conflictFreeExit: boolean; parentBypassed: boolean; notes: string }
  >;
}

const FAMILIES_SEED: SeedFamilyConfig[] = [
  {
    code: "ASEL01",
    parentName: "Asel (34, Marketing Manager — Segment A)",
    childName: "Alikhan",
    childGrade: 3,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: true,
    wtpPlan: "3,500 KZT/month Unlimited Family Plan",
    passcodes: ["4829", "7315", "2940", "8162", "5503", "9274", "6138"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20, notes: "Read 12 pages of Harry Potter" },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10, notes: "Notebooks neatly stacked" },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20, notes: "Read Kazakh folk tales" },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        {
          type: "READING_VOICE",
          status: "PENDING",
          rewardMinutes: 20,
          notes: "30s summary of Chapter 4 — waiting for moderator approval",
          includeMedia: true,
        },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Handed over iPad right when timer hit 00:00!" },
      2: { conflictFreeExit: true, parentBypassed: false, notes: "Zero shouting at 20:30, huge relief after work." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Calm evening routine." },
    },
  },
  {
    code: "NURL02",
    parentName: "Nurlan (38, Bank IT Lead — Segment A)",
    childName: "Sanzhar",
    childGrade: 4,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: true,
    wtpPlan: "3,500 KZT/month Unlimited Family Plan",
    passcodes: ["1945", "6028", "3871", "9412", "5260", "7743", "8319"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      3: [
        {
          type: "DESK_PHOTO",
          status: "PENDING",
          rewardMinutes: 10,
          notes: "Clean desk photo uploaded before math quiz",
          includeMedia: true,
        },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Sanzhar liked the neutral referee rules." },
      2: { conflictFreeExit: true, parentBypassed: false, notes: "Calm evening." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Great progress on Day 3." },
    },
  },
  {
    code: "MADI03",
    parentName: "Madina (32, Big-4 Auditor — Segment A)",
    childName: "Amina",
    childGrade: 2,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: true,
    wtpPlan: "1,000 KZT 2-Week Pilot Deposit",
    passcodes: ["3318", "8490", "2157", "6643", "9012", "4785", "1269"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Very smooth first day." },
      2: { conflictFreeExit: true, parentBypassed: false, notes: "Amina cleaned her desk without me asking!" },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Peaceful dinner." },
    },
  },
  {
    code: "YERL04",
    parentName: "Yerlan (41, Construction Director — Segment B)",
    childName: "Timur",
    childGrade: 4,
    baselineConflictsPerWeek: 6,
    currentDay: 3,
    wtpCommitted: false,
    wtpPlan: null,
    passcodes: ["5042", "9183", "4427", "7601", "2389", "6514", "8930"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Worked well on Day 1." },
      2: { conflictFreeExit: false, parentBypassed: true, notes: "Was on an urgent client call at 17:00, clicked Emergency Unlock." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Back on track today." },
    },
  },
  {
    code: "DINA05",
    parentName: "Dinara (36, Product Designer — Segment A)",
    childName: "Ayaulym",
    childGrade: 3,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: true,
    wtpPlan: "3,500 KZT/month Unlimited Family Plan",
    passcodes: ["7712", "3094", "6581", "1247", "8835", "4902", "5368"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "100% independent completion!" },
      2: { conflictFreeExit: true, parentBypassed: false, notes: "Loved the 5-minute warning chime." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Zero arguments all 3 days." },
    },
  },
  {
    code: "AIGE06",
    parentName: "Aigerim (35, FinTech PM — New Segment A)",
    childName: "miras",
    childGrade: 2,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: true,
    wtpPlan: "1,000 KZT 2-Week Pilot Deposit",
    passcodes: ["2468", "1357", "8642", "9753", "3141", "5926", "5358"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Miras was excited to unlock the code himself." },
      2: { conflictFreeExit: true, parentBypassed: false, notes: "Calm shutdown at 20:15." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "No reminders needed from me." },
    },
  },
  {
    code: "DAUR07",
    parentName: "Dauren (39, Telecom Architect — New Segment A)",
    childName: "Nursultan",
    childGrade: 3,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: false,
    wtpPlan: null,
    passcodes: ["6190", "4208", "7531", "8024", "1963", "3487", "9215"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Good start." },
      2: { conflictFreeExit: false, parentBypassed: false, notes: "Slight grumbling on Day 2 when YouTube ended, lasted ~3 mins." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Much calmer today." },
    },
  },
  {
    code: "SAUL08",
    parentName: "Saule (33, Medical Clinic Operations — New Segment A)",
    childName: "Inkar",
    childGrade: 4,
    baselineConflictsPerWeek: 7,
    currentDay: 3,
    wtpCommitted: true,
    wtpPlan: "3,500 KZT/month Unlimited Family Plan",
    passcodes: ["9081", "4726", "5319", "6840", "2973", "1504", "8632"],
    dayQuests: {
      1: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
      2: [
        { type: "QUIZ", status: "APPROVED", score: 4, rewardMinutes: 20 },
        { type: "READING_VOICE", status: "APPROVED", rewardMinutes: 20 },
      ],
      3: [
        { type: "QUIZ", status: "APPROVED", score: 5, rewardMinutes: 20 },
        { type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
      ],
    },
    dayLogs: {
      1: { conflictFreeExit: true, parentBypassed: false, notes: "Inkar loves the math quiz." },
      2: { conflictFreeExit: true, parentBypassed: false, notes: "Peaceful evening." },
      3: { conflictFreeExit: true, parentBypassed: false, notes: "Already pre-committed to monthly plan." },
    },
  },
];

async function main() {
  console.log("Seeding ScreenQuest SQLite database...");

  await prisma.questSubmission.deleteMany();
  await prisma.dailyPasscode.deleteMany();
  await prisma.dailyLog.deleteMany();
  await prisma.family.deleteMany();
  await prisma.quizQuestion.deleteMany();

  // 1. Seed Question Bank
  for (const q of QUESTION_BANK) {
    await prisma.quizQuestion.create({
      data: {
        id: q.id,
        grade: q.grade,
        dayNumber: q.dayNumber,
        questionIndex: q.questionIndex,
        subject: q.subject,
        prompt: q.prompt,
        optionsJson: JSON.stringify(q.options),
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      },
    });
  }

  // 2. Seed 8 Pilot Families
  const now = new Date();
  const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);

  for (const fConfig of FAMILIES_SEED) {
    const childFormatted =
      fConfig.childName.charAt(0).toUpperCase() + fConfig.childName.slice(1);

    const family = await prisma.family.create({
      data: {
        code: fConfig.code,
        parentName: fConfig.parentName,
        childName: childFormatted,
        childGrade: fConfig.childGrade,
        baselineConflictsPerWeek: fConfig.baselineConflictsPerWeek,
        currentDay: fConfig.currentDay,
        wtpCommitted: fConfig.wtpCommitted,
        wtpPlan: fConfig.wtpPlan,
      },
    });

    // Create 7-day passcodes
    for (let day = 1; day <= 7; day++) {
      const questsForDay = fConfig.dayQuests[day] ?? [];
      const earned = questsForDay
        .filter((q) => q.status === "APPROVED")
        .reduce((sum, q) => sum + q.rewardMinutes, 0);

      await prisma.dailyPasscode.create({
        data: {
          familyId: family.id,
          dayNumber: day,
          passcode: fConfig.passcodes[day - 1] ?? "1234",
          earnedMinutes: earned,
          unlockedAt: earned > 0 ? tenMinutesAgo : null,
        },
      });

      // Create QuestSubmissions for this day
      for (const q of questsForDay) {
        let mediaDataUrl: string | null = null;
        if (q.status === "PENDING" && q.includeMedia) {
          mediaDataUrl =
            q.type === "READING_VOICE"
              ? DEMO_AUDIO_DATA_URL
              : DEMO_DESK_SVG_DATA_URL;
        }

        await prisma.questSubmission.create({
          data: {
            familyId: family.id,
            dayNumber: day,
            type: q.type,
            status: q.status,
            score: q.score ?? null,
            mediaDataUrl,
            notes: q.notes ?? null,
            rewardMinutes: q.rewardMinutes,
            submittedAt: tenMinutesAgo,
            verifiedAt: q.status === "APPROVED" ? now : null,
          },
        });
      }

      // Create DailyLog if present
      const log = fConfig.dayLogs[day];
      if (log) {
        await prisma.dailyLog.create({
          data: {
            familyId: family.id,
            dayNumber: day,
            conflictFreeExit: log.conflictFreeExit,
            parentBypassed: log.parentBypassed,
            notes: log.notes,
            loggedAt: now,
          },
        });
      }
    }
  }

  console.log("Seeded 8 target families + Grade 2-4 Question Bank successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

