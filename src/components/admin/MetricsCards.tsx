"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Target,
  ShieldAlert,
  HeartHandshake,
  CreditCard,
  TrendingDown,
} from "lucide-react";
import { ExperimentTelemetryReport } from "@/services/metrics.service";

interface MetricsCardsProps {
  telemetry: ExperimentTelemetryReport;
}

export function MetricsCards({ telemetry }: MetricsCardsProps) {
  const verdictStyles = {
    SUPPORTED: {
      bg: "bg-emerald-950 border-emerald-400 text-white",
      badge: "bg-emerald-400 text-slate-950",
      icon: <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />,
    },
    MIXED: {
      bg: "bg-amber-950 border-amber-400 text-white",
      badge: "bg-amber-400 text-slate-950",
      icon: <AlertTriangle className="w-8 h-8 text-amber-400 shrink-0" />,
    },
    WEAKENED: {
      bg: "bg-rose-950 border-rose-400 text-white",
      badge: "bg-rose-400 text-slate-950",
      icon: <XCircle className="w-8 h-8 text-rose-400 shrink-0" />,
    },
  }[telemetry.verdict];

  return (
    <div className="space-y-6">
      {/* Automated Lean Startup Decision Verdict Banner */}
      <div
        className={`rounded-2xl p-6 border-2 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${verdictStyles.bg}`}
      >
        <div className="flex items-start gap-4">
          {verdictStyles.icon}
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Automated Lean Startup Decision Rule Verdict:
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${verdictStyles.badge}`}
              >
                {telemetry.verdictLabel}
              </span>
            </div>
            <p className="text-sm text-slate-200 mt-1.5 max-w-3xl">
              {telemetry.verdictRationale}
            </p>
          </div>
        </div>

        <div className="text-xs bg-white/10 px-4 py-3 rounded-xl border border-white/15 shrink-0 space-y-1 font-mono">
          <div>Rule: TCR &gt;= 60% | PBR &lt;= 15% | CFER &gt;= 70%</div>
          <div className="text-emerald-300 font-bold">
            Live: TCR {telemetry.tcrPercent}% | PBR {telemetry.pbrPercent}% | CFER{" "}
            {telemetry.cferPercent}%
          </div>
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: TCR */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>TCR (Task Completion)</span>
            <Target className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900">
              {telemetry.tcrPercent}%
            </span>
            <span
              className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                telemetry.tcrPercent >= 60
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Target &gt;= 60%
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {telemetry.totalApprovedQuests} of {telemetry.totalPossibleQuests}{" "}
            available quests approved across {telemetry.activeFamilies} families
          </p>
        </div>

        {/* KPI 2: PBR */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>PBR (Parental Bypass)</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900">
              {telemetry.pbrPercent}%
            </span>
            <span
              className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                telemetry.pbrPercent <= 15
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              Target &lt;= 15%
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {telemetry.bypassedDays} manual bypasses out of{" "}
            {telemetry.totalLoggedDays} logged family-days
          </p>
        </div>

        {/* KPI 3: CFER */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>CFER (Conflict-Free Exit)</span>
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900">
              {telemetry.cferPercent}%
            </span>
            <span
              className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                telemetry.cferPercent >= 70
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Target &gt;= 70%
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {telemetry.calmEvenings}/{telemetry.totalLoggedDays} calm 20:30
            exits (vs {telemetry.baselineConflictPercent}% pre-pilot conflict)
          </p>
        </div>

        {/* KPI 4: WTP Conversion */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Day 7 WTP Conversion</span>
            <CreditCard className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900">
              {telemetry.wtpConversionPercent}%
            </span>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
              {telemetry.wtpCommittedCount}/{telemetry.activeFamilies} Paid/Committed
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            1,000 KZT 2-week deposit or 3,500 KZT/month plan commitments
          </p>
        </div>
      </div>

      {/* Novelty Decay Panel: Days 1-3 vs Days 5-7 Comparison */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Novelty Decay Analysis (Days 1–3 vs. Days 5–7 Retention)
            </h3>
            <p className="text-xs text-slate-500">
              Tracks whether children sustain quest completion after initial excitement wears off (Warning threshold: &gt;15% drop)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 font-semibold">Days 1–3 TCR: </span>
            <strong className="text-slate-900 text-sm">
              {telemetry.tcrDays1To3Percent}%
            </strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 font-semibold">Days 5–7 TCR: </span>
            <strong className="text-slate-900 text-sm">
              {telemetry.tcrDays5To7Percent}%
            </strong>
          </div>
          <div
            className={`px-3.5 py-2 rounded-xl font-bold border ${
              telemetry.noveltyDecayWarning
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            Decay Delta: {telemetry.noveltyDecayDelta}%{" "}
            {telemetry.noveltyDecayWarning
              ? "⚠️ (>15% Novelty Drop)"
              : "✓ Stable Retention"}
          </div>
        </div>
      </div>
    </div>
  );
}

