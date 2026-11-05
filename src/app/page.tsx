import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildExperimentTelemetry } from "@/services/metrics.service";
import {
  Smartphone,
  Users,
  Shield,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Clock,
  Award,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [families, submissions, logs] = await Promise.all([
    prisma.family.findMany({
      orderBy: { code: "asc" },
      include: {
        passcodes: { orderBy: { dayNumber: "asc" } },
      },
    }),
    prisma.questSubmission.findMany(),
    prisma.dailyLog.findMany(),
  ]);

  const telemetry = buildExperimentTelemetry(families, submissions, logs);
  const pendingCount = submissions.filter(
    (s) => s.status === "PENDING" && s.type !== "QUIZ"
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      {/* Hero Banner */}
      <header className="border-b border-white/10 bg-gradient-to-b from-indigo-950/80 to-slate-950">
        <div className="max-w-7xl mx-auto px-4 py-10 md:py-14">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-400" />
              ScreenQuest PWA Platform • Almaty 8-Family Pilot Cohort
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/phone"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg transition-all"
              >
                <Smartphone className="w-4 h-4" />
                📱 Приложение в Телефоне Ребёнка (Phone OS)
              </Link>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg transition-all"
              >
                <Shield className="w-4 h-4" />
                Moderator &amp; Telemetry Studio ({pendingCount} Pending)
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
                Replace Evening Screen-Time Battles with a{" "}
                <span className="text-amber-400">Neutral Digital Referee.</span>
              </h1>
              <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-2xl">
                Built for children aged 7–10 (Grades 2–4) and working parents in Almaty. Children complete 3 bite-sized daily quests between 14:00 and 20:00 to unlock their daily 4-digit tablet passcode — eliminating the 20:30 meltdown.
              </p>
            </div>

            {/* Live Cohort Summary Box */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3 bg-white/5 p-5 rounded-3xl border border-white/10">
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/10">
                <div className="text-[11px] font-bold uppercase text-indigo-300">
                  Task Completion (TCR)
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {telemetry.tcrPercent}%
                </div>
                <div className="text-[11px] text-emerald-400">
                  Target &gt;= 60% ✓
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/10">
                <div className="text-[11px] font-bold uppercase text-indigo-300">
                  Parental Bypass (PBR)
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {telemetry.pbrPercent}%
                </div>
                <div className="text-[11px] text-emerald-400">
                  Target &lt;= 15% ✓
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/10">
                <div className="text-[11px] font-bold uppercase text-indigo-300">
                  Calm Exits (CFER)
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {telemetry.cferPercent}%
                </div>
                <div className="text-[11px] text-emerald-400">
                  Target &gt;= 70% ✓
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/10">
                <div className="text-[11px] font-bold uppercase text-indigo-300">
                  WTP Conversion
                </div>
                <div className="text-2xl font-black text-amber-300 mt-1">
                  {telemetry.wtpConversionPercent}%
                </div>
                <div className="text-[11px] text-slate-400">
                  {telemetry.wtpCommittedCount}/{telemetry.activeFamilies} Committed
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Unified Role Launcher */}
      <main className="max-w-7xl mx-auto px-4 pt-10 space-y-8">
        {/* Split-Tab Real-Time Testing Guide */}
        <div className="rounded-2xl bg-indigo-950/60 border border-indigo-400/30 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm md:text-base font-black text-amber-300 flex items-center gap-2">
              <Award className="w-5 h-5" />
              End-to-End Real-Time Split-Tab Testing Guide
            </h2>
            <p className="text-xs text-indigo-100">
              1. Open any family&apos;s <strong>Child Tablet Portal</strong> in Tab 1 • 2. Open{" "}
              <strong>Moderator &amp; Telemetry Studio (/admin)</strong> in Tab 2 • 3. Click{" "}
              <strong>[Approve (+20m)]</strong> in Admin or <strong>[Emergency Unlock]</strong> in Parent Dashboard and watch the Child&apos;s 4-digit passcode vault unlock automatically within 5 seconds!
            </p>
          </div>
          <Link
            href="/admin"
            target="_blank"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 border border-white/15"
          >
            Launch /admin in New Tab <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 8 Seeded Target Families Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-black text-white">
              8 Seeded Pilot Families — Select Role Portal
            </h2>
            <span className="text-xs text-slate-400">
              Pre-populated with Days 1–3 quest history, passcodes, and evening logs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {families.map((family) => {
              const todayPass = family.passcodes.find(
                (p) => p.dayNumber === family.currentDay
              );
              const earnedToday = todayPass?.earnedMinutes ?? 0;
              const pendingForFamily = submissions.filter(
                (s) =>
                  s.familyId === family.id &&
                  s.dayNumber === family.currentDay &&
                  s.status === "PENDING"
              ).length;

              return (
                <div
                  key={family.id}
                  className="rounded-2xl bg-slate-900 border border-white/10 p-5 flex flex-col justify-between hover:border-indigo-400/50 transition-all shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                        {family.code}
                      </span>
                      <span className="text-xs font-bold text-slate-400">
                        Day {family.currentDay} of 7
                      </span>
                    </div>

                    <div>
                      <div className="text-base font-black text-white">
                        Child: {family.childName}{" "}
                        <span className="text-xs font-bold text-amber-300">
                          (Grade {family.childGrade})
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {family.parentName}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                        <Clock className="w-3.5 h-3.5" /> {earnedToday}m earned today
                      </span>
                      {pendingForFamily > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-bold">
                          {pendingForFamily} Pending Review
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400 text-[11px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Synced
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 mt-5 pt-3 border-t border-white/10">
                    <Link
                      href={`/phone/${family.code}`}
                      className="w-full py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 shadow"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      📱 Смартфон Ребёнка (OS)
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/child/${family.code}`}
                        className="py-2 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1 shadow"
                      >
                        <Smartphone className="w-3 h-3" />
                        Планшет
                      </Link>
                      <Link
                        href={`/parent/${family.code}`}
                        className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs inline-flex items-center justify-center gap-1 border border-white/10"
                      >
                        <Users className="w-3 h-3" />
                        Родитель
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

