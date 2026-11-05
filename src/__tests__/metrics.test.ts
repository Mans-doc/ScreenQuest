import { describe, it, expect } from "vitest";
import {
  getQuestionsForGradeAndDay,
  gradeQuizSubmission,
} from "@/services/quiz.service";
import {
  applyQuestApprovalToSession,
  calculateTimerStatus,
  getQuestRewardMinutes,
} from "@/services/session.service";
import {
  calculateTCR,
  calculatePBR,
  calculateCFER,
  evaluateDecisionVerdict,
  buildExperimentTelemetry,
  generateMetricsCsv,
} from "@/services/metrics.service";

describe("Quiz Engine Service (quiz.service.ts)", () => {
  it("returns 5 questions (3 Math + 2 English) for Grades 2, 3, and 4 across Days 1-7", () => {
    for (const grade of [2, 3, 4]) {
      const qs = getQuestionsForGradeAndDay(grade, 1);
      expect(qs).toHaveLength(5);
      expect(qs.filter((q) => q.subject === "MATH")).toHaveLength(3);
      expect(qs.filter((q) => q.subject === "ENGLISH")).toHaveLength(2);
    }
  });

  it("passes quiz when score >= 4 out of 5 and awards +20 minutes", () => {
    const questions = getQuestionsForGradeAndDay(3, 1);
    const selected = questions.map((q, idx) =>
      idx < 4 ? q.correctIndex : (q.correctIndex + 1) % 4
    );
    const result = gradeQuizSubmission(questions, selected);
    expect(result.score).toBe(4);
    expect(result.passed).toBe(true);
    expect(result.status).toBe("APPROVED");
    expect(result.rewardMinutes).toBe(20);
  });

  it("rejects quiz when score < 4 out of 5 and provides explanations for retry", () => {
    const questions = getQuestionsForGradeAndDay(2, 1);
    const selected = questions.map((q, idx) =>
      idx < 3 ? q.correctIndex : (q.correctIndex + 1) % 4
    );
    const result = gradeQuizSubmission(questions, selected);
    expect(result.score).toBe(3);
    expect(result.passed).toBe(false);
    expect(result.status).toBe("REJECTED");
    expect(result.rewardMinutes).toBe(0);
    expect(result.results[3].isCorrect).toBe(false);
    expect(result.results[3].explanation.length).toBeGreaterThan(5);
  });
});

describe("Session & Passcode Vault Service (session.service.ts)", () => {
  it("maps quest rewards accurately (+20 QUIZ, +20 READING_VOICE, +10 DESK_PHOTO)", () => {
    expect(getQuestRewardMinutes("QUIZ")).toBe(20);
    expect(getQuestRewardMinutes("READING_VOICE")).toBe(20);
    expect(getQuestRewardMinutes("DESK_PHOTO")).toBe(10);
  });

  it("unlocks the daily 4-digit passcode and accumulates earned minutes up to +50m", () => {
    const t0 = new Date("2026-11-05T10:00:00Z");
    let state = { passcode: "4829", earnedMinutes: 0, unlockedAt: null as Date | null };

    // Initially locked
    const lockedStatus = calculateTimerStatus(state, false, t0);
    expect(lockedStatus.isUnlocked).toBe(false);
    expect(lockedStatus.displayPasscode).toBe("••••");

    // Approve QUIZ (+20m)
    state = applyQuestApprovalToSession(state, "QUIZ", t0);
    expect(state.earnedMinutes).toBe(20);
    expect(state.unlockedAt).toEqual(t0);

    // Approve READING_VOICE (+20m) & DESK_PHOTO (+10m)
    state = applyQuestApprovalToSession(state, "READING_VOICE", t0);
    state = applyQuestApprovalToSession(state, "DESK_PHOTO", t0);
    expect(state.earnedMinutes).toBe(50);

    // Check countdown 46 minutes later (4 minutes remaining -> triggers 5-min warning)
    const tLater = new Date(t0.getTime() + 46 * 60 * 1000);
    const activeStatus = calculateTimerStatus(state, false, tLater);
    expect(activeStatus.isUnlocked).toBe(true);
    expect(activeStatus.displayPasscode).toBe("4829");
    expect(activeStatus.remainingSeconds).toBe(240);
    expect(activeStatus.isLowTimeWarning).toBe(true);
    expect(activeStatus.isExpired).toBe(false);
  });
});

describe("Lean Startup Telemetry & Decision Verdict Service (metrics.service.ts)", () => {
  it("calculates TCR, PBR, and CFER percentages accurately", () => {
    // 8 families, 3 days, 3 quests/day = 72 possible quests. 54 completed = 75%
    expect(calculateTCR(54, 8, 3)).toBe(75);
    // 2 bypasses out of 24 logged days = 8.3%
    expect(calculatePBR(2, 24)).toBe(8.3);
    // 19 calm evenings out of 24 logged days = 79.2%
    expect(calculateCFER(19, 24)).toBe(79.2);
  });

  it("evaluates SUPPORTED, MIXED, and WEAKENED verdicts according to Lean Startup rules", () => {
    expect(evaluateDecisionVerdict(72, 10, 78).verdict).toBe("SUPPORTED");
    expect(evaluateDecisionVerdict(65, 22, 75).verdict).toBe("MIXED"); // PBR > 15%
    expect(evaluateDecisionVerdict(35, 10, 75).verdict).toBe("WEAKENED"); // TCR < 40%
    expect(evaluateDecisionVerdict(70, 10, 45).verdict).toBe("WEAKENED"); // CFER < 50%
  });

  it("computes cohort telemetry, novelty decay delta (Days 1-3 vs Days 5-7), WTP conversion, and CSV export", () => {
    const families = [
      {
        id: "f1",
        code: "ASEL01",
        parentName: "Asel (34, Marketing Manager)",
        childName: "Alikhan",
        childGrade: 3,
        baselineConflictsPerWeek: 7,
        currentDay: 7,
        wtpCommitted: true,
        wtpPlan: "3,500 KZT/month Unlimited Plan",
      },
      {
        id: "f2",
        code: "NURL02",
        parentName: "Nurlan (38, IT Lead)",
        childName: "Amina",
        childGrade: 2,
        baselineConflictsPerWeek: 7,
        currentDay: 7,
        wtpCommitted: false,
        wtpPlan: null,
      },
    ];

    const submissions = [];
    // Days 1-3: both families complete 3 quests/day = 18/18 (100% TCR Days 1-3)
    for (const fId of ["f1", "f2"]) {
      for (const day of [1, 2, 3]) {
        for (const type of ["QUIZ", "READING_VOICE", "DESK_PHOTO"]) {
          submissions.push({
            familyId: fId,
            dayNumber: day,
            type,
            status: "APPROVED",
            rewardMinutes: 20,
          });
        }
      }
    }
    // Days 5-7: f1 completes 2/day (6), f2 completes 1/day (3) => 9/18 (50% TCR Days 5-7)
    for (const day of [5, 6, 7]) {
      submissions.push(
        { familyId: "f1", dayNumber: day, type: "QUIZ", status: "APPROVED", rewardMinutes: 20 },
        { familyId: "f1", dayNumber: day, type: "DESK_PHOTO", status: "APPROVED", rewardMinutes: 10 },
        { familyId: "f2", dayNumber: day, type: "QUIZ", status: "APPROVED", rewardMinutes: 20 }
      );
    }

    const logs = [
      { familyId: "f1", dayNumber: 1, conflictFreeExit: true, parentBypassed: false },
      { familyId: "f1", dayNumber: 2, conflictFreeExit: true, parentBypassed: false },
      { familyId: "f2", dayNumber: 1, conflictFreeExit: true, parentBypassed: false },
      { familyId: "f2", dayNumber: 2, conflictFreeExit: false, parentBypassed: true },
    ];

    const report = buildExperimentTelemetry(families, submissions, logs);
    expect(report.tcrDays1To3Percent).toBe(100);
    expect(report.tcrDays5To7Percent).toBe(50);
    expect(report.noveltyDecayDelta).toBe(50);
    expect(report.noveltyDecayWarning).toBe(true);
    expect(report.wtpConversionPercent).toBe(50);

    const csv = generateMetricsCsv(report);
    expect(csv).toContain("ASEL01");
    expect(csv).toContain("COHORT_TOTAL");
  });
});

