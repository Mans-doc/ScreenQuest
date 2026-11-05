"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Smartphone,
  Shield,
  CheckCircle2,
  Clock,
  Lock,
  Unlock,
  Calendar,
  TrendingUp,
} from "lucide-react";
import { PasscodeManager } from "@/components/parent/PasscodeManager";
import { BypassButton } from "@/components/parent/BypassButton";
import { EveningCheckinCard } from "@/components/parent/EveningCheckinCard";
import { WtpOfferModal } from "@/components/parent/WtpOfferModal";
import { formatAlmatyTime } from "@/lib/timezone";

interface ParentDashboardPayload {
  family: {
    id: string;
    code: string;
    parentName: string;
    childName: string;
    childGrade: number;
    baselineConflictsPerWeek: number;
    currentDay: number;
    wtpCommitted: boolean;
    wtpPlan: string | null;
    passcodes: Array<{
      id: string;
      dayNumber: number;
      passcode: string;
      earnedMinutes: number;
      unlockedAt: string | null;
    }>;
    submissions: Array<{
      id: string;
      dayNumber: number;
      type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO";
      status: "PENDING" | "APPROVED" | "REJECTED";
      score: number | null;
      notes: string | null;
      rewardMinutes: number;
      submittedAt: string;
    }>;
    dailyLogs: Array<{
      id: string;
      dayNumber: number;
      conflictFreeExit: boolean;
      parentBypassed: boolean;
      notes: string | null;
      loggedAt: string;
    }>;
  };
  currentDay: number;
  timerStatus: {
    isUnlocked: boolean;
    displayPasscode: string;
    earnedMinutes: number;
    remainingSeconds: number;
  };
  todayPasscode: {
    dayNumber: number;
    passcode: string;
    earnedMinutes: number;
    unlockedAt: string | null;
  };
  todayLog: {
    id: string;
    dayNumber: number;
    conflictFreeExit: boolean;
    parentBypassed: boolean;
    notes: string | null;
    loggedAt: string;
  } | null;
  todaySubmissions: Array<{
    id: string;
    dayNumber: number;
    type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO";
    status: "PENDING" | "APPROVED" | "REJECTED";
    score: number | null;
    notes: string | null;
    rewardMinutes: number;
    submittedAt: string;
  }>;
}

export default function ParentDashboardPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "ASEL01").toUpperCase();

  const [data, setData] = useState<ParentDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchParentData = useCallback(async () => {
    try {
      const res = await fetch(`/api/family/${code}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    fetchParentData();
    const poll = setInterval(fetchParentData, 5000);
    return () => clearInterval(poll);
  }, [fetchParentData]);

  const handleSwitchDay = async (day: number) => {
    await fetch(`/api/family/${code}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentDay: day }),
    });
    fetchParentData();
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-slate-700 font-semibold">
        Loading Executive Parent Dashboard...
      </div>
    );
  }

  const { family, currentDay, timerStatus, todayPasscode, todayLog, todaySubmissions } =
    data;

  const questCatalog: Array<{
    type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO";
    label: string;
    minutes: number;
  }> = [
    { type: "QUIZ", label: "Math & English Quiz (5 Qs)", minutes: 20 },
    { type: "READING_VOICE", label: "Read 10 Pages (30s Voice)", minutes: 20 },
    { type: "DESK_PHOTO", label: "Clean Study Desk Photo", minutes: 10 },
  ];

  const calmCount = family.dailyLogs.filter((l) => l.conflictFreeExit).length;
  const loggedCount = family.dailyLogs.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Executive Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <ArrowLeft className="w-4 h-4" />
              All Families
            </Link>
            <div>
              <h1 className="text-sm md:text-base font-black text-slate-900">
                {family.parentName}
              </h1>
              <p className="text-xs text-slate-500">
                Child: <strong>{family.childName}</strong> (Grade{" "}
                {family.childGrade}) • Invite Code:{" "}
                <span className="font-mono font-bold text-indigo-600">
                  {family.code}
                </span>
              </p>
            </div>
          </div>

          {/* Pilot Day Selector */}
          <div className="flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-500 mr-1" />
            <span className="text-xs font-bold text-slate-600 mr-1">Day:</span>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSwitchDay(d)}
                className={`w-6 h-6 rounded-lg text-xs font-black transition-all ${
                  currentDay === d
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/child/${family.code}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Child Tablet View
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        {/* 1. Today's Live Progress View & KPI Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Day {currentDay} Tablet Status</span>
              {timerStatus.isUnlocked ? (
                <Unlock className="w-4 h-4 text-emerald-600" />
              ) : (
                <Lock className="w-4 h-4 text-slate-400" />
              )}
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900">
                {timerStatus.isUnlocked ? "Unlocked" : "Locked"}
              </span>
              <span className="font-mono text-lg font-black px-2.5 py-0.5 rounded-lg bg-slate-100 text-indigo-700">
                Code: {todayPasscode.passcode}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {todayPasscode.unlockedAt
                ? `Unlocked at ${formatAlmatyTime(todayPasscode.unlockedAt, false)}`
                : "Locked until child finishes 1st quest"}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Screen Minutes Earned Today</span>
              <Clock className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-black text-indigo-600">
                {timerStatus.earnedMinutes} min
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                / 50 min max
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Remaining timer:{" "}
              <strong>
                {Math.floor(timerStatus.remainingSeconds / 60)}m{" "}
                {timerStatus.remainingSeconds % 60}s
              </strong>
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Calm Evenings vs Baseline</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-600">
                {calmCount} / {loggedCount || 1}
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                calm evenings
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Pre-pilot baseline: {family.baselineConflictsPerWeek}/7 evenings had conflict
            </p>
          </div>
        </div>

        {/* Today's Completed Quests Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-black text-slate-900 mb-3">
            {family.childName}&apos;s Quest Progress Today (Day {currentDay})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {questCatalog.map((item) => {
              const sub = todaySubmissions.find((s) => s.type === item.type);
              return (
                <div
                  key={item.type}
                  className={`p-4 rounded-xl border flex flex-col justify-between ${
                    sub?.status === "APPROVED"
                      ? "bg-emerald-50/70 border-emerald-200"
                      : sub?.status === "PENDING"
                      ? "bg-amber-50/70 border-amber-200"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="text-indigo-700">+{item.minutes} min</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                          sub?.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : sub?.status === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {sub?.status ?? "NOT STARTED"}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {item.label}
                    </div>
                    {sub?.notes && (
                      <p className="text-xs text-slate-600 mt-1">{sub.notes}</p>
                    )}
                  </div>
                  {sub?.submittedAt && (
                    <div className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {formatAlmatyTime(sub.submittedAt, false)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. 7-Day Passcode Rotation Table */}
        <PasscodeManager
          familyCode={family.code}
          currentDay={currentDay}
          passcodes={family.passcodes}
          onUpdated={fetchParentData}
        />

        {/* 3. Emergency Unlock (Bypass Rules) Button */}
        <BypassButton
          familyCode={family.code}
          todayPasscode={todayPasscode.passcode}
          alreadyBypassed={todayLog?.parentBypassed ?? false}
          onBypassed={fetchParentData}
        />

        {/* 4. Daily 20:30 Evening Check-in Card */}
        <EveningCheckinCard
          familyCode={family.code}
          currentDay={currentDay}
          todayLog={todayLog}
          allLogs={family.dailyLogs}
          onSaved={fetchParentData}
        />

        {/* 5. Day 7 Subscription / Deposit Commitment Card */}
        <WtpOfferModal
          familyCode={family.code}
          wtpCommitted={family.wtpCommitted}
          wtpPlan={family.wtpPlan}
          onUpdated={fetchParentData}
        />
      </main>
    </div>
  );
}

