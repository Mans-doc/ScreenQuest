"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Brain,
  BookOpen,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowLeft,
  Shield,
  Users,
  Calendar,
} from "lucide-react";
import { ScreenTimer } from "@/components/child/ScreenTimer";
import { QuizModal } from "@/components/child/QuizModal";
import { VoiceRecorder } from "@/components/child/VoiceRecorder";
import { PhotoUploader } from "@/components/child/PhotoUploader";

interface QuestSubmission {
  id: string;
  dayNumber: number;
  type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO";
  status: "PENDING" | "APPROVED" | "REJECTED";
  score: number | null;
  notes: string | null;
  rewardMinutes: number;
}

interface ChildPortalPayload {
  family: {
    id: string;
    code: string;
    parentName: string;
    childName: string;
    childGrade: number;
    currentDay: number;
  };
  currentDay: number;
  timerStatus: {
    isUnlocked: boolean;
    displayPasscode: string;
    earnedMinutes: number;
    remainingSeconds: number;
    isExpired: boolean;
    isLowTimeWarning: boolean;
  };
  todayLog: {
    parentBypassed: boolean;
    conflictFreeExit: boolean;
  } | null;
  todaySubmissions: QuestSubmission[];
  questions: Array<{
    id: string;
    questionIndex: number;
    subject: "MATH" | "ENGLISH";
    prompt: string;
    options: string[];
  }>;
}

export default function ChildPortalPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "ASEL01").toUpperCase();

  const [data, setData] = useState<ChildPortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);

  const fetchPortalData = useCallback(async () => {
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

  // Initial load + 5-second real-time polling so moderator approvals unlock screen automatically
  useEffect(() => {
    fetchPortalData();
    const poll = setInterval(fetchPortalData, 5000);
    return () => clearInterval(poll);
  }, [fetchPortalData]);

  const handleSwitchDay = async (day: number) => {
    await fetch(`/api/family/${code}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentDay: day }),
    });
    fetchPortalData();
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 animate-bounce mx-auto flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <p className="text-lg font-bold">Loading Child Tablet Portal...</p>
        </div>
      </div>
    );
  }

  const getQuestStatus = (type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO") => {
    return data.todaySubmissions.find((s) => s.type === type) ?? null;
  };

  const quizSub = getQuestStatus("QUIZ");
  const voiceSub = getQuestStatus("READING_VOICE");
  const photoSub = getQuestStatus("DESK_PHOTO");

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 text-slate-100 pb-16">
      {/* Top Navigation & Split-Tab Testing Bar */}
      <header className="border-b border-white/10 bg-slate-950/60 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              All Families
            </Link>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-200">
              Family Code: <strong>{data.family.code}</strong>
            </span>
          </div>

          {/* Pilot Day Switcher (1..7) */}
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-xl border border-white/10">
            <Calendar className="w-3.5 h-3.5 text-indigo-300 mr-1" />
            <span className="text-xs font-bold text-indigo-200 mr-1">Day:</span>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSwitchDay(d)}
                className={`w-7 h-7 rounded-lg text-xs font-black transition-all ${
                  data.currentDay === d
                    ? "bg-amber-400 text-slate-950 shadow"
                    : "text-slate-300 hover:bg-white/10"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/phone/${data.family.code}`}
              className="inline-flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 shadow"
            >
              📱 Режим Смартфона (Phone OS)
            </Link>
            <Link
              href={`/parent/${data.family.code}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10"
            >
              <Users className="w-3.5 h-3.5" />
              Parent View
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-400/30"
            >
              <Shield className="w-3.5 h-3.5" />
              Moderator Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-8">
        {/* Top Vault & Countdown Component */}
        <ScreenTimer
          childName={data.family.childName}
          childGrade={data.family.childGrade}
          currentDay={data.currentDay}
          isUnlocked={data.timerStatus.isUnlocked}
          displayPasscode={data.timerStatus.displayPasscode}
          earnedMinutes={data.timerStatus.earnedMinutes}
          remainingSecondsServer={data.timerStatus.remainingSeconds}
          parentBypassed={data.todayLog?.parentBypassed ?? false}
        />

        {/* 3 Daily Quest Cards */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-400" />
              Today&apos;s 3 Screen-Time Quests (Day {data.currentDay})
            </h2>
            <span className="text-xs text-indigo-200 font-medium">
              Live polling active (every 5s)
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quest 1: Interactive 5-Question Quiz (+20m) */}
            <div className="rounded-3xl bg-white text-slate-900 p-6 shadow-xl border-4 border-indigo-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black uppercase tracking-wider">
                    +20 Minutes • Instant
                  </span>
                  <StatusPill status={quizSub?.status} />
                </div>

                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Brain className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      1. Math &amp; English Quiz
                    </h3>
                    <p className="text-xs text-slate-600">
                      5 multiple-choice questions for Grade {data.family.childGrade}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  Score at least <strong>4 out of 5</strong> to automatically unlock{" "}
                  <strong>+20 minutes</strong> of tablet time right now!
                </p>

                {quizSub?.score !== undefined && quizSub?.score !== null && (
                  <div className="mt-3 px-3.5 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
                    Latest Score: {quizSub.score} / 5{" "}
                    {quizSub.status === "APPROVED"
                      ? "— Passed! 🎉"
                      : "— Try again to reach 4/5!"}
                  </div>
                )}
              </div>

              <div className="mt-6">
                {quizSub?.status === "APPROVED" ? (
                  <div className="w-full py-3.5 px-4 rounded-2xl bg-emerald-100 text-emerald-900 font-black text-sm flex items-center justify-center gap-2 border-2 border-emerald-300">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    +20 Minutes Earned Today!
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuizOpen(true)}
                    className="w-full py-4 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-base shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Brain className="w-5 h-5" />
                    {quizSub?.status === "REJECTED"
                      ? "Retry 5-Question Quiz"
                      : "Start 5-Question Quiz"}
                  </button>
                )}
              </div>
            </div>

            {/* Quest 2: Read 10 Pages Voice Summary (+20m) */}
            <div className="rounded-3xl bg-white text-slate-900 p-6 shadow-xl border-4 border-purple-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-black uppercase tracking-wider">
                    +20 Minutes • Voice Note
                  </span>
                  <StatusPill status={voiceSub?.status} />
                </div>

                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      2. Read 10 Pages Summary
                    </h3>
                    <p className="text-xs text-slate-600">
                      Record a 30-second voice note about what you read
                    </p>
                  </div>
                </div>

                {voiceSub?.notes && (
                  <div className="mt-2 px-3 py-2 rounded-xl bg-slate-100 text-xs text-slate-700">
                    <strong>Note:</strong> {voiceSub.notes}
                  </div>
                )}

                {voiceSub?.status === "APPROVED" ? (
                  <div className="mt-6 w-full py-3.5 px-4 rounded-2xl bg-emerald-100 text-emerald-900 font-black text-sm flex items-center justify-center gap-2 border-2 border-emerald-300">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    +20 Minutes Approved!
                  </div>
                ) : voiceSub?.status === "PENDING" ? (
                  <div className="mt-6 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-xs space-y-1.5">
                    <div className="font-extrabold flex items-center gap-1.5 text-sm">
                      <Clock className="w-4 h-4 text-amber-600 animate-spin" />
                      Waiting for Moderator Approval...
                    </div>
                    <p>
                      Open <strong>/admin</strong> in another tab and click{" "}
                      <strong>[Approve (+20m)]</strong> — this screen will unlock automatically within 5 seconds!
                    </p>
                  </div>
                ) : (
                  <VoiceRecorder
                    familyCode={data.family.code}
                    onSubmitted={fetchPortalData}
                  />
                )}
              </div>
            </div>

            {/* Quest 3: Clean Study Desk Photo (+10m) */}
            <div className="rounded-3xl bg-white text-slate-900 p-6 shadow-xl border-4 border-emerald-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black uppercase tracking-wider">
                    +10 Minutes • Photo
                  </span>
                  <StatusPill status={photoSub?.status} />
                </div>

                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      3. Clean Study Desk Photo
                    </h3>
                    <p className="text-xs text-slate-600">
                      Organize your books &amp; pencils and snap a photo
                    </p>
                  </div>
                </div>

                {photoSub?.notes && (
                  <div className="mt-2 px-3 py-2 rounded-xl bg-slate-100 text-xs text-slate-700">
                    <strong>Note:</strong> {photoSub.notes}
                  </div>
                )}

                {photoSub?.status === "APPROVED" ? (
                  <div className="mt-6 w-full py-3.5 px-4 rounded-2xl bg-emerald-100 text-emerald-900 font-black text-sm flex items-center justify-center gap-2 border-2 border-emerald-300">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    +10 Minutes Approved!
                  </div>
                ) : photoSub?.status === "PENDING" ? (
                  <div className="mt-6 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-xs space-y-1.5">
                    <div className="font-extrabold flex items-center gap-1.5 text-sm">
                      <Clock className="w-4 h-4 text-amber-600 animate-spin" />
                      Waiting for Moderator Approval...
                    </div>
                    <p>
                      Open <strong>/admin</strong> in another tab and click{" "}
                      <strong>[Approve (+10m)]</strong> to see instant unlock!
                    </p>
                  </div>
                ) : (
                  <PhotoUploader
                    familyCode={data.family.code}
                    onSubmitted={fetchPortalData}
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Interactive 5-Question Quiz Modal */}
      <QuizModal
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        familyCode={data.family.code}
        childGrade={data.family.childGrade}
        questions={data.questions}
        onCompleted={fetchPortalData}
      />
    </div>
  );
}

function StatusPill({
  status,
}: {
  status?: "PENDING" | "APPROVED" | "REJECTED";
}) {
  if (status === "APPROVED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
      </span>
    );
  }
  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
        <Clock className="w-3.5 h-3.5" /> In Review
      </span>
    );
  }
  if (status === "REJECTED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
        <AlertCircle className="w-3.5 h-3.5" /> Ask to Redo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
      To Do
    </span>
  );
}

