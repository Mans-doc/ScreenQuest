"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Shield, RefreshCw } from "lucide-react";
import {
  ReviewQueue,
  QueueSubmissionItem,
} from "@/components/admin/ReviewQueue";
import { MetricsCards } from "@/components/admin/MetricsCards";
import { CohortTable } from "@/components/admin/CohortTable";
import { ExperimentTelemetryReport } from "@/services/metrics.service";

interface AdminPayload {
  telemetry: ExperimentTelemetryReport;
  pendingQueue: QueueSubmissionItem[];
  recentlyVerified: QueueSubmissionItem[];
}

export default function AdminStudioPage() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await fetch("/api/metrics", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
    const poll = setInterval(fetchMetrics, 5000);
    return () => clearInterval(poll);
  }, [fetchMetrics]);

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-slate-700 font-semibold">
        Loading Moderator Studio &amp; Lean Telemetry Engine...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Top Studio Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              Launcher Home
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <div>
                <h1 className="text-sm md:text-base font-black">
                  ScreenQuest Moderator Studio &amp; Lean Telemetry Dashboard
                </h1>
                <p className="text-[11px] text-slate-400">
                  Real-time Quest Verification Queue + TCR, PBR, CFER &amp; WTP Validation Engine
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchMetrics}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Telemetry
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 space-y-6">
        {/* 1. Live Verification Queue */}
        <ReviewQueue
          pendingQueue={data.pendingQueue}
          recentlyVerified={data.recentlyVerified}
          onVerified={fetchMetrics}
        />

        {/* 2. Real-time Product-Market Fit & Experiment Telemetry Cards */}
        <MetricsCards telemetry={data.telemetry} />

        {/* 3. Per-Family Breakdown Table + CSV Export */}
        <CohortTable families={data.telemetry.familyBreakdown} />
      </main>
    </div>
  );
}

