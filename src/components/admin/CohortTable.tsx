"use client";

import React from "react";
import Link from "next/link";
import { Download, Smartphone, Users, CheckCircle2 } from "lucide-react";
import { FamilyCohortSummary } from "@/services/metrics.service";

interface CohortTableProps {
  families: FamilyCohortSummary[];
}

export function CohortTable({ families }: CohortTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">
            Per-Family Cohort Telemetry Breakdown (8 Target Families)
          </h2>
          <p className="text-xs text-slate-500">
            Live metrics across Segment A &amp; Segment B working parents in Almaty
          </p>
        </div>

        <a
          href="/api/metrics?format=csv"
          download="screenquest-telemetry-report.csv"
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4" />
          Download CSV Report
        </a>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold bg-slate-50">
              <th className="py-3 px-3 rounded-tl-xl">Code</th>
              <th className="py-3 px-3">Parent &amp; Segment</th>
              <th className="py-3 px-3">Child (Grade)</th>
              <th className="py-3 px-3">Day</th>
              <th className="py-3 px-3">TCR</th>
              <th className="py-3 px-3">PBR (Bypasses)</th>
              <th className="py-3 px-3">CFER (Calm)</th>
              <th className="py-3 px-3">WTP Commitment</th>
              <th className="py-3 px-3 rounded-tr-xl text-right">Portals</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {families.map((f) => (
              <tr key={f.familyId} className="hover:bg-slate-50/80">
                <td className="py-3.5 px-3 font-mono font-black text-indigo-600">
                  {f.code}
                </td>
                <td className="py-3.5 px-3 font-semibold text-slate-900">
                  {f.parentName}
                </td>
                <td className="py-3.5 px-3 text-slate-700">
                  <strong>{f.childName}</strong> (Gr. {f.childGrade})
                </td>
                <td className="py-3.5 px-3 font-bold text-slate-700">
                  Day {f.currentDay}
                </td>
                <td className="py-3.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      f.tcrPercent >= 60
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {f.tcrPercent}%
                  </span>{" "}
                  <span className="text-slate-400">
                    ({f.approvedQuests}/{f.totalAvailableQuests})
                  </span>
                </td>
                <td className="py-3.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      f.pbrPercent <= 15
                        ? "bg-slate-100 text-slate-700"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {f.pbrPercent}%
                  </span>{" "}
                  <span className="text-slate-400">
                    ({f.bypassCount}/{f.loggedDays})
                  </span>
                </td>
                <td className="py-3.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      f.cferPercent >= 70
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {f.cferPercent}%
                  </span>{" "}
                  <span className="text-slate-400">
                    ({f.calmEvenings}/{f.loggedDays})
                  </span>
                </td>
                <td className="py-3.5 px-3">
                  {f.wtpCommitted ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {f.wtpPlan}
                    </span>
                  ) : (
                    <span className="text-slate-400">Not committed</span>
                  )}
                </td>
                <td className="py-3.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                  <Link
                    href={`/child/${f.code}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold"
                  >
                    <Smartphone className="w-3 h-3" /> Child
                  </Link>
                  <Link
                    href={`/parent/${f.code}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                  >
                    <Users className="w-3 h-3" /> Parent
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

