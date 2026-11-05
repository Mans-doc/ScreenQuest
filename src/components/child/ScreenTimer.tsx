"use client";

import React, { useEffect, useState, useRef } from "react";
import confetti from "canvas-confetti";
import {
  Lock,
  Unlock,
  Clock,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  Volume2,
} from "lucide-react";

interface ScreenTimerProps {
  childName: string;
  childGrade: number;
  currentDay: number;
  isUnlocked: boolean;
  displayPasscode: string;
  earnedMinutes: number;
  remainingSecondsServer: number;
  parentBypassed: boolean;
}

export function ScreenTimer({
  childName,
  childGrade,
  currentDay,
  isUnlocked,
  displayPasscode,
  earnedMinutes,
  remainingSecondsServer,
  parentBypassed,
}: ScreenTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(remainingSecondsServer);
  const prevUnlockedRef = useRef(isUnlocked);
  const prevMinutesRef = useRef(earnedMinutes);
  const warningPlayedRef = useRef(false);

  // Sync with server polling updates
  useEffect(() => {
    setSecondsLeft(remainingSecondsServer);
  }, [remainingSecondsServer]);

  // Trigger celebratory confetti when vault unlocks or earned minutes increase
  useEffect(() => {
    const newlyUnlocked = !prevUnlockedRef.current && isUnlocked;
    const minutesIncreased = earnedMinutes > prevMinutesRef.current;

    if (newlyUnlocked || (isUnlocked && minutesIncreased)) {
      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.55 },
        });
      } catch {
        // Ignore in non-canvas environments
      }
    }

    prevUnlockedRef.current = isUnlocked;
    prevMinutesRef.current = earnedMinutes;
  }, [isUnlocked, earnedMinutes]);

  // Live 1-second countdown ticker
  useEffect(() => {
    if (!isUnlocked || secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isUnlocked, secondsLeft]);

  const isLowTime = isUnlocked && secondsLeft > 0 && secondsLeft <= 300;

  // Play gentle Web Audio chime once when entering 5-minute warning window
  useEffect(() => {
    if (isLowTime && !warningPlayedRef.current) {
      warningPlayedRef.current = true;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      } catch {
        // Ignore if audio context blocked by browser autoplay policy
      }
    }
  }, [isLowTime]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedCountdown = `${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")}`;

  return (
    <div className="rounded-3xl bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 text-white p-6 md:p-8 shadow-2xl border-2 border-indigo-400/30">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/15">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 font-black text-2xl flex items-center justify-center shadow-lg">
            {childName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {childName}&apos;s Quest Board
              </h1>
              <span className="px-3 py-1 rounded-full bg-indigo-500/30 border border-indigo-300/40 text-xs font-bold uppercase tracking-wider text-indigo-100">
                Grade {childGrade}
              </span>
            </div>
            <p className="text-indigo-200 text-sm mt-0.5">
              Pilot Day {currentDay} of 7 • Complete quests to unlock your tablet passcode!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-right">
            <div className="text-xs uppercase tracking-wider text-indigo-200 font-semibold">
              Earned Today
            </div>
            <div className="text-2xl font-black text-amber-300">
              {earnedMinutes} <span className="text-sm font-bold">min / 50m max</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Passcode Vault + Live Countdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 items-center">
        {/* Left: 4-Digit Passcode Vault */}
        <div
          className={`rounded-2xl p-6 border-2 transition-all ${
            isUnlocked
              ? "bg-emerald-500/20 border-emerald-400 shadow-lg shadow-emerald-500/10"
              : "bg-slate-900/70 border-white/15"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-200">
              {isUnlocked ? (
                <>
                  <Unlock className="w-4 h-4 text-emerald-300" />
                  <span className="text-emerald-300">
                    Vault Unlocked! Enter on Tablet:
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-300" />
                  <span>Daily 4-Digit Tablet Passcode Vault</span>
                </>
              )}
            </span>
            {parentBypassed && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400/20 text-amber-200 border border-amber-300/40">
                Parent Emergency Unlock
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 my-2">
            {(isUnlocked ? displayPasscode.split("") : ["🔒", "🔒", "🔒", "🔒"]).map(
              (digit, idx) => (
                <div
                  key={idx}
                  className={`w-16 h-20 md:w-20 md:h-24 rounded-2xl flex items-center justify-center text-3xl md:text-5xl font-black tracking-widest shadow-inner transition-transform ${
                    isUnlocked
                      ? "bg-white text-slate-950 scale-105 border-2 border-emerald-300"
                      : "bg-slate-800/90 text-slate-400 border border-white/10"
                  }`}
                >
                  {digit}
                </div>
              )
            )}
          </div>

          <p className="text-xs text-center text-indigo-200 mt-3">
            {isUnlocked ? (
              <span className="inline-flex items-center gap-1 text-emerald-200 font-medium">
                <Sparkles className="w-3.5 h-3.5" /> Awesome job! Each approved quest adds more screen time.
              </span>
            ) : (
              "Finish at least 1 quest below to reveal today's 4-digit code!"
            )}
          </p>
        </div>

        {/* Right: Active Visual Countdown Timer */}
        <div
          className={`rounded-2xl p-6 border-2 flex flex-col justify-between ${
            isLowTime
              ? "bg-amber-500/25 border-amber-400 animate-pulse"
              : "bg-white/5 border-white/15"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-200">
              <Clock className="w-4 h-4 text-amber-300" />
              Active Screen Time Countdown
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-indigo-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Auto-Syncs Every 5s
            </span>
          </div>

          <div className="my-4 text-center">
            <div className="text-5xl md:text-6xl font-black font-mono tracking-tight text-white">
              {isUnlocked ? formattedCountdown : "00:00"}
            </div>
            <p className="text-xs text-indigo-200 mt-2">
              {isUnlocked
                ? secondsLeft > 0
                  ? "Screen time is running — enjoy your games or videos!"
                  : "Time is up for now! Complete another quest to add more minutes."
                : "Timer starts automatically when your first quest is approved."}
            </p>
          </div>

          {isLowTime && (
            <div className="rounded-xl bg-amber-400 text-slate-950 px-4 py-2.5 text-xs font-extrabold flex items-center gap-2 shadow">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>
                5-Minute Warning! Wrap up your current round so you can hand over the tablet calmly.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

