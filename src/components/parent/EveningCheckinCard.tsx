"use client";

import React, { useState, useEffect } from "react";
import { Moon, CheckCircle2, AlertCircle, Save } from "lucide-react";
import { formatAlmatyTime } from "@/lib/timezone";

interface DailyLogRecord {
  id: string;
  dayNumber: number;
  conflictFreeExit: boolean;
  parentBypassed: boolean;
  notes: string | null;
  loggedAt: string;
}

interface EveningCheckinCardProps {
  familyCode: string;
  currentDay: number;
  todayLog: DailyLogRecord | null;
  allLogs: DailyLogRecord[];
  onSaved: () => void;
}

export function EveningCheckinCard({
  familyCode,
  currentDay,
  todayLog,
  allLogs,
  onSaved,
}: EveningCheckinCardProps) {
  const [conflictFreeExit, setConflictFreeExit] = useState<boolean>(
    todayLog?.conflictFreeExit ?? true
  );
  const [parentBypassed, setParentBypassed] = useState<boolean>(
    todayLog?.parentBypassed ?? false
  );
  const [notes, setNotes] = useState<string>(todayLog?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setConflictFreeExit(todayLog?.conflictFreeExit ?? true);
    setParentBypassed(todayLog?.parentBypassed ?? false);
    setNotes(todayLog?.notes ?? "");
  }, [todayLog, currentDay]);

  const handleSaveCheckin = async () => {
    setSaving(true);
    try {
      await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode,
          dayNumber: currentDay,
          conflictFreeExit,
          parentBypassed,
          notes: notes.trim() || "20:30 evening check-in logged by parent",
        }),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-900 text-amber-300 flex items-center justify-center shrink-0">
            <Moon className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              20:30 Almaty Evening Check-In (Day {currentDay})
            </span>
            <h3 className="text-base font-black text-slate-900">
              Daily Conflict-Free Exit Rate (CFER) Log
            </h3>
          </div>
        </div>
        {todayLog && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Logged: {formatAlmatyTime(todayLog.loggedAt, false)}
          </span>
        )}
      </div>

      {/* Question 1: CFER */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
        <p className="text-xs md:text-sm font-bold text-slate-800">
          1. Did screen shutdown pass calmly today without tantrums or shouting lasting &gt;2 minutes?
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setConflictFreeExit(true)}
            className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              conflictFreeExit
                ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Yes — Calm Shutdown
          </button>
          <button
            type="button"
            onClick={() => setConflictFreeExit(false)}
            className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              !conflictFreeExit
                ? "bg-rose-600 border-rose-600 text-white shadow-sm"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <AlertCircle className="w-4 h-4" />
            No — Tantrum / Conflict
          </button>
        </div>
      </div>

      {/* Question 2: PBR */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
        <p className="text-xs md:text-sm font-bold text-slate-800">
          2. Did you manually bypass the quest rules at any point today?
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setParentBypassed(false)}
            className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              !parentBypassed
                ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            No — Followed Rules
          </button>
          <button
            type="button"
            onClick={() => setParentBypassed(true)}
            className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              parentBypassed
                ? "bg-amber-500 border-amber-500 text-slate-950 shadow-sm"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Yes — Manually Bypassed
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Evening notes (e.g., Handed over tablet calmly after 5-min warning)"
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800"
        />
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveCheckin}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm shrink-0"
        >
          <Save className="w-4 h-4" />
          {savedNotice
            ? "Check-In Saved!"
            : saving
            ? "Saving..."
            : `Save Day ${currentDay} Check-In`}
        </button>
      </div>

      {/* Mini Log History */}
      {allLogs.length > 0 && (
        <div className="pt-3 border-t border-slate-100">
          <div className="text-xs font-bold text-slate-500 mb-2">
            Logged Evening History ({allLogs.length} days):
          </div>
          <div className="flex flex-wrap gap-2">
            {allLogs.map((l) => (
              <span
                key={l.id}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  l.conflictFreeExit
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                Day {l.dayNumber}: {l.conflictFreeExit ? "Calm ✓" : "Conflict ✗"}
                {l.parentBypassed ? " (Bypassed)" : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

