export type MetricFamily = {id: string; currentDay: number; wtpCommitted: boolean};
export type MetricQuest = {familyId: string; dayNumber: number; type: string; status: string};
export type MetricLog = {familyId: string; dayNumber: number; conflictFreeExit: boolean; parentBypassed: boolean; checkedInAt: Date | string | null};
const rate = (n: number, d: number) => d ? n / d * 100 : 0;
export function decisionVerdict(tcr: number, pbr: number, cfer: number, hasEvenings = true) {
  if (!hasEvenings) return 'MIXED';
  if (tcr >= 60 && pbr <= 15 && cfer >= 70) return 'SUPPORTED';
  if (tcr < 40 || cfer < 50) return 'WEAKENED';
  return 'MIXED';
}
export function calculateMetrics(families: MetricFamily[], submissions: MetricQuest[], logs: MetricLog[]) {
  const ids = new Map(families.map(f => [f.id, f]));
  const validDay = (v: {familyId: string; dayNumber: number}) => v.dayNumber >= 1 && v.dayNumber <= (ids.get(v.familyId)?.currentDay ?? 0);
  const approved = [...new Map(submissions.filter(q => validDay(q) && q.status === 'APPROVED').map(q => [`${q.familyId}/${q.dayNumber}/${q.type}`, q])).values()];
  const days = [...new Map(logs.filter(validDay).map(l => [`${l.familyId}/${l.dayNumber}`, l])).values()];
  const evenings = days.filter(l => l.checkedInAt !== null);
  const familyDays = families.reduce((sum, f) => sum + Math.max(0, Math.min(7, f.currentDay)), 0);
  const windowTcr = (start: number, end: number) => {
    const count = families.reduce((sum, f) => sum + Math.max(0, Math.min(f.currentDay, end) - start + 1), 0);
    return count ? rate(approved.filter(q => q.dayNumber >= start && q.dayNumber <= end).length, count * 3) : null;
  };
  const tcr = rate(approved.length, familyDays * 3), pbr = rate(days.filter(l => l.parentBypassed).length, days.length), cfer = rate(evenings.filter(l => l.conflictFreeExit).length, evenings.length);
  const earlyTcr = windowTcr(1, 3), lateTcr = windowTcr(5, 7);
  const noveltyDelta = earlyTcr !== null && lateTcr !== null ? earlyTcr - lateTcr : null;
  return {tcr, pbr, cfer, wtp: rate(families.filter(f => f.wtpCommitted).length, families.length), earlyTcr, lateTcr, noveltyDelta, noveltyWarning: noveltyDelta !== null && noveltyDelta > 15, verdict: decisionVerdict(tcr, pbr, cfer, evenings.length > 0), approved: approved.length, familyDays, loggedDays: days.length, loggedEvenings: evenings.length, conflictBaseline: 100};
}
