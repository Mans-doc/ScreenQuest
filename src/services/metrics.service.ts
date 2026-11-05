export type DecisionVerdict = "SUPPORTED" | "MIXED" | "WEAKENED";

export interface RawQuestRecord {
  familyId: string;
  dayNumber: number;
  type: string;
  status: string; // "PENDING" | "APPROVED" | "REJECTED"
  rewardMinutes: number;
}

export interface RawDailyLogRecord {
  familyId: string;
  dayNumber: number;
  conflictFreeExit: boolean;
  parentBypassed: boolean;
}

export interface RawFamilyRecord {
  id: string;
  code: string;
  parentName: string;
  childName: string;
  childGrade: number;
  baselineConflictsPerWeek: number;
  currentDay: number;
  wtpCommitted: boolean;
  wtpPlan?: string | null;
}

export interface FamilyCohortSummary {
  familyId: string;
  code: string;
  parentName: string;
  childName: string;
  childGrade: number;
  currentDay: number;
  approvedQuests: number;
  totalAvailableQuests: number;
  tcrPercent: number;
  bypassCount: number;
  loggedDays: number;
  pbrPercent: number;
  calmEvenings: number;
  cferPercent: number;
  baselineConflictRatePercent: number;
  wtpCommitted: boolean;
  wtpPlan: string | null;
}

export interface ExperimentTelemetryReport {
  activeFamilies: number;
  totalApprovedQuests: number;
  totalPossibleQuests: number;
  tcrPercent: number; // Overall Task Completion Rate
  tcrDays1To3Percent: number;
  tcrDays5To7Percent: number;
  noveltyDecayDelta: number; // tcrDays1To3 - tcrDays5To7
  noveltyDecayWarning: boolean; // True if delta > 15%
  totalLoggedDays: number;
  bypassedDays: number;
  pbrPercent: number; // Parental Bypass Rate
  calmEvenings: number;
  cferPercent: number; // Conflict-Free Exit Rate
  baselineConflictPercent: number; // 100% conflict baseline from problem statement
  wtpCommittedCount: number;
  wtpConversionPercent: number;
  verdict: DecisionVerdict;
  verdictLabel: string;
  verdictRationale: string;
  familyBreakdown: FamilyCohortSummary[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Calculates Task Completion Rate:
 * approvedQuests / (activeFamilies * 3 * activeDays) * 100
 */
export function calculateTCR(
  approvedQuests: number,
  activeFamilies: number,
  activeDays: number
): number {
  if (activeFamilies <= 0 || activeDays <= 0) return 0;
  const totalPossible = activeFamilies * 3 * activeDays;
  return round1((approvedQuests / totalPossible) * 100);
}

/**
 * Calculates Parental Bypass Rate (PBR):
 * (daysWithParentBypass / totalLoggedFamilyDays) * 100
 */
export function calculatePBR(
  daysWithParentBypass: number,
  totalLoggedFamilyDays: number
): number {
  if (totalLoggedFamilyDays <= 0) return 0;
  return round1((daysWithParentBypass / totalLoggedFamilyDays) * 100);
}

/**
 * Calculates Conflict-Free Exit Rate (CFER):
 * (calmEvenings / totalLoggedEvenings) * 100
 */
export function calculateCFER(
  calmEvenings: number,
  totalLoggedEvenings: number
): number {
  if (totalLoggedEvenings <= 0) return 0;
  return round1((calmEvenings / totalLoggedEvenings) * 100);
}

/**
 * Evaluates the Lean Startup Automated Decision Verdict:
 * - SUPPORTED (PERSEVERE): TCR >= 60% AND PBR <= 15% AND CFER >= 70%
 * - WEAKENED (PIVOT): TCR < 40% OR CFER < 50%
 * - MIXED (IMPROVE): Any intermediate combination
 */
export function evaluateDecisionVerdict(
  tcrPercent: number,
  pbrPercent: number,
  cferPercent: number
): {
  verdict: DecisionVerdict;
  verdictLabel: string;
  verdictRationale: string;
} {
  if (tcrPercent < 40 || cferPercent < 50) {
    return {
      verdict: "WEAKENED",
      verdictLabel: "WEAKENED (PIVOT)",
      verdictRationale:
        "Critical threshold missed (TCR < 40% or CFER < 50%). Gamified quests are not suficientemente reducing evening screen-time conflict.",
    };
  }

  if (tcrPercent >= 60 && pbrPercent <= 15 && cferPercent >= 70) {
    return {
      verdict: "SUPPORTED",
      verdictLabel: "SUPPORTED (PERSEVERE)",
      verdictRationale:
        "All 3 primary validation thresholds passed (TCR >= 60%, PBR <= 15%, CFER >= 70%). Strong Product-Market Fit signal for Almaty working parents.",
    };
  }

  return {
    verdict: "MIXED",
    verdictLabel: "MIXED (IMPROVE)",
    verdictRationale:
      "Partial validation achieved. Iterate on quest friction, evening reminder timing, or parental bypass guardrails before scaling.",
  };
}

export function buildExperimentTelemetry(
  families: RawFamilyRecord[],
  submissions: RawQuestRecord[],
  logs: RawDailyLogRecord[]
): ExperimentTelemetryReport {
  const activeFamilies = families.length;

  const familyBreakdown: FamilyCohortSummary[] = families.map((family) => {
    const activeDays = Math.max(1, family.currentDay);
    const totalAvailableQuests = activeDays * 3;
    const familyApproved = submissions.filter(
      (s) =>
        s.familyId === family.id &&
        s.status === "APPROVED" &&
        s.dayNumber <= activeDays
    ).length;

    const familyLogs = logs.filter((l) => l.familyId === family.id);
    const loggedDays = familyLogs.length;
    const bypassCount = familyLogs.filter((l) => l.parentBypassed).length;
    const calmEvenings = familyLogs.filter((l) => l.conflictFreeExit).length;

    return {
      familyId: family.id,
      code: family.code,
      parentName: family.parentName,
      childName: family.childName,
      childGrade: family.childGrade,
      currentDay: family.currentDay,
      approvedQuests: familyApproved,
      totalAvailableQuests,
      tcrPercent:
        totalAvailableQuests > 0
          ? round1((familyApproved / totalAvailableQuests) * 100)
          : 0,
      bypassCount,
      loggedDays,
      pbrPercent: calculatePBR(bypassCount, loggedDays),
      calmEvenings,
      cferPercent: calculateCFER(calmEvenings, loggedDays),
      baselineConflictRatePercent: round1(
        (Math.min(7, family.baselineConflictsPerWeek) / 7) * 100
      ),
      wtpCommitted: family.wtpCommitted,
      wtpPlan: family.wtpPlan ?? null,
    };
  });

  const totalApprovedQuests = familyBreakdown.reduce(
    (sum, f) => sum + f.approvedQuests,
    0
  );
  const totalPossibleQuests = familyBreakdown.reduce(
    (sum, f) => sum + f.totalAvailableQuests,
    0
  );
  const tcrPercent =
    totalPossibleQuests > 0
      ? round1((totalApprovedQuests / totalPossibleQuests) * 100)
      : 0;

  // Days 1-3 vs Days 5-7 Novelty Decay calculation
  let d13Approved = 0;
  let d13Possible = 0;
  let d57Approved = 0;
  let d57Possible = 0;

  for (const family of families) {
    const daysIn1To3 = Math.min(3, Math.max(0, family.currentDay));
    d13Possible += daysIn1To3 * 3;
    d13Approved += submissions.filter(
      (s) =>
        s.familyId === family.id &&
        s.status === "APPROVED" &&
        s.dayNumber >= 1 &&
        s.dayNumber <= daysIn1To3
    ).length;

    const daysIn5To7 =
      family.currentDay >= 5 ? Math.min(3, family.currentDay - 4) : 0;
    d57Possible += daysIn5To7 * 3;
    d57Approved += submissions.filter(
      (s) =>
        s.familyId === family.id &&
        s.status === "APPROVED" &&
        s.dayNumber >= 5 &&
        s.dayNumber <= Math.min(7, family.currentDay)
    ).length;
  }

  const tcrDays1To3Percent =
    d13Possible > 0 ? round1((d13Approved / d13Possible) * 100) : 0;
  const tcrDays5To7Percent =
    d57Possible > 0
      ? round1((d57Approved / d57Possible) * 100)
      : tcrDays1To3Percent; // If cohort hasn't reached Day 5 yet, delta is 0

  const noveltyDecayDelta = round1(tcrDays1To3Percent - tcrDays5To7Percent);
  const noveltyDecayWarning = noveltyDecayDelta > 15;

  const totalLoggedDays = logs.length;
  const bypassedDays = logs.filter((l) => l.parentBypassed).length;
  const calmEvenings = logs.filter((l) => l.conflictFreeExit).length;

  const pbrPercent = calculatePBR(bypassedDays, totalLoggedDays);
  const cferPercent = calculateCFER(calmEvenings, totalLoggedDays);

  const wtpCommittedCount = families.filter((f) => f.wtpCommitted).length;
  const wtpConversionPercent =
    activeFamilies > 0
      ? round1((wtpCommittedCount / activeFamilies) * 100)
      : 0;

  const { verdict, verdictLabel, verdictRationale } = evaluateDecisionVerdict(
    tcrPercent,
    pbrPercent,
    cferPercent
  );

  return {
    activeFamilies,
    totalApprovedQuests,
    totalPossibleQuests,
    tcrPercent,
    tcrDays1To3Percent,
    tcrDays5To7Percent,
    noveltyDecayDelta,
    noveltyDecayWarning,
    totalLoggedDays,
    bypassedDays,
    pbrPercent,
    calmEvenings,
    cferPercent,
    baselineConflictPercent: 100,
    wtpCommittedCount,
    wtpConversionPercent,
    verdict,
    verdictLabel,
    verdictRationale,
    familyBreakdown,
  };
}

export function generateMetricsCsv(report: ExperimentTelemetryReport): string {
  const headers = [
    "FamilyCode",
    "ParentName",
    "ChildName",
    "Grade",
    "CurrentDay",
    "ApprovedQuests",
    "AvailableQuests",
    "TCR_Percent",
    "BypassedDays",
    "LoggedDays",
    "PBR_Percent",
    "CalmEvenings",
    "CFER_Percent",
    "WTP_Committed",
    "WTP_Plan",
  ];

  const rows = report.familyBreakdown.map((f) => [
    f.code,
    `"${f.parentName}"`,
    `"${f.childName}"`,
    f.childGrade,
    f.currentDay,
    f.approvedQuests,
    f.totalAvailableQuests,
    f.tcrPercent,
    f.bypassCount,
    f.loggedDays,
    f.pbrPercent,
    f.calmEvenings,
    f.cferPercent,
    f.wtpCommitted ? "YES" : "NO",
    `"${f.wtpPlan ?? "NONE"}"`,
  ]);

  const summaryRow = [
    "COHORT_TOTAL",
    `"All ${report.activeFamilies} Families"`,
    `"Verdict: ${report.verdict}"`,
    "-",
    "-",
    report.totalApprovedQuests,
    report.totalPossibleQuests,
    report.tcrPercent,
    report.bypassedDays,
    report.totalLoggedDays,
    report.pbrPercent,
    report.calmEvenings,
    report.cferPercent,
    `${report.wtpConversionPercent}%`,
    `"DecayDelta: ${report.noveltyDecayDelta}%"`,
  ];

  return [
    headers.join(","),
    ...rows.map((r) => r.join(",")),
    summaryRow.join(","),
  ].join("\n");
}

