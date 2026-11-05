export type QuestType = "QUIZ" | "READING_VOICE" | "DESK_PHOTO";

export const QUEST_REWARD_MAP: Record<QuestType, number> = {
  QUIZ: 20,
  READING_VOICE: 20,
  DESK_PHOTO: 10,
};

export interface PasscodeSessionState {
  passcode: string;
  earnedMinutes: number;
  unlockedAt: Date | null;
}

export interface UnlockedTimerStatus {
  isUnlocked: boolean;
  displayPasscode: string;
  earnedMinutes: number;
  remainingSeconds: number;
  isExpired: boolean;
  isLowTimeWarning: boolean; // True when > 0 and <= 300 seconds (5 minutes)
}

export function getQuestRewardMinutes(type: QuestType): number {
  return QUEST_REWARD_MAP[type] ?? 10;
}

export function applyQuestApprovalToSession(
  current: PasscodeSessionState,
  questType: QuestType,
  now: Date = new Date()
): PasscodeSessionState {
  const reward = getQuestRewardMinutes(questType);
  const newEarnedMinutes = Math.min(60, current.earnedMinutes + reward);

  // If previously locked or expired, set unlockedAt to now (or extend from existing unlockedAt)
  let nextUnlockedAt = current.unlockedAt;
  if (!nextUnlockedAt) {
    nextUnlockedAt = now;
  } else {
    const elapsedSeconds = Math.floor(
      (now.getTime() - nextUnlockedAt.getTime()) / 1000
    );
    const previousTotalSeconds = current.earnedMinutes * 60;
    if (elapsedSeconds >= previousTotalSeconds) {
      // Previous session already expired; start fresh from now with the new reward
      return {
        passcode: current.passcode,
        earnedMinutes: reward,
        unlockedAt: now,
      };
    }
  }

  return {
    passcode: current.passcode,
    earnedMinutes: newEarnedMinutes,
    unlockedAt: nextUnlockedAt,
  };
}

export function calculateTimerStatus(
  session: PasscodeSessionState,
  parentBypassed: boolean = false,
  now: Date = new Date()
): UnlockedTimerStatus {
  const isUnlocked =
    parentBypassed || (session.earnedMinutes > 0 && session.unlockedAt !== null);

  if (!isUnlocked) {
    return {
      isUnlocked: false,
      displayPasscode: "••••",
      earnedMinutes: session.earnedMinutes,
      remainingSeconds: 0,
      isExpired: false,
      isLowTimeWarning: false,
    };
  }

  const effectiveMinutes =
    parentBypassed && session.earnedMinutes === 0 ? 30 : session.earnedMinutes;
  const startTime = session.unlockedAt ?? now;
  const totalAllowedSeconds = effectiveMinutes * 60;
  const elapsedSeconds = Math.max(
    0,
    Math.floor((now.getTime() - startTime.getTime()) / 1000)
  );
  const remainingSeconds = Math.max(0, totalAllowedSeconds - elapsedSeconds);
  const isExpired = remainingSeconds === 0 && totalAllowedSeconds > 0;
  const isLowTimeWarning = remainingSeconds > 0 && remainingSeconds <= 300;

  return {
    isUnlocked: true,
    displayPasscode: session.passcode,
    earnedMinutes: effectiveMinutes,
    remainingSeconds,
    isExpired,
    isLowTimeWarning,
  };
}

