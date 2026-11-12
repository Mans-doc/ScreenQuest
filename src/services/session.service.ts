export const REWARDS = { QUIZ: 20, READING_VOICE: 20, DESK_PHOTO: 10 } as const;
export type QuestType = keyof typeof REWARDS;
export function rewardSession(earnedMinutes: number, endsAt: Date | null, reward: number, now: Date) {
  if (!Number.isInteger(reward) || reward <= 0 || reward > 60 || earnedMinutes < 0) throw new Error('Invalid reward');
  return {earnedMinutes: earnedMinutes + reward, sessionEndsAt: new Date(Math.max(endsAt?.getTime() ?? 0, now.getTime()) + reward * 60_000)};
}
export function remainingSeconds(endsAt: Date | string | null, now = new Date()) {
  return endsAt ? Math.max(0, Math.ceil((new Date(endsAt).getTime() - now.getTime()) / 1000)) : 0;
}
export function canRevealCode(earnedMinutes: number, bypassed: boolean) { return earnedMinutes > 0 || bypassed; }
export function validPasscode(value: unknown): value is string { return typeof value === 'string' && /^\d{4}$/.test(value); }
export function almatyTime(date: Date | string) { return new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit'}).format(new Date(date)); }
