"use client";

import React, { useState, useEffect } from "react";
import { KeyRound, Save, Check, RefreshCw } from "lucide-react";

interface PasscodeRecord {
  dayNumber: number;
  passcode: string;
  earnedMinutes: number;
  unlockedAt: string | null;
}

interface PasscodeManagerProps {
  familyCode: string;
  currentDay: number;
  passcodes: PasscodeRecord[];
  onUpdated: () => void;
}

export function PasscodeManager({
  familyCode,
  currentDay,
  passcodes,
  onUpdated,
}: PasscodeManagerProps) {
  const [codes, setCodes] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    const map: Record<number, string> = {};
    for (let d = 1; d <= 7; d++) {
      const found = passcodes.find((p) => p.dayNumber === d);
      map[d] = found?.passcode ?? "1234";
    }
    setCodes(map);
  }, [passcodes]);

  const handleRandomizeAll = () => {
    const next: Record<number, string> = {};
    for (let d = 1; d <= 7; d++) {
      next[d] = String(Math.floor(1000 + Math.random() * 9000));
    }
    setCodes(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = Object.entries(codes).map(([day, code]) => ({
        dayNumber: Number(day),
        passcode: code.padStart(4, "0").slice(0, 4),
      }));
      await fetch(`/api/family/${familyCode}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcodes: payload }),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              7-Day OS Passcode Rotation Table
            </h3>
            <p className="text-xs text-slate-500">
              Set the 4-digit Screen Time / Family Link unlock codes for Days 1–7
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRandomizeAll}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Generate Random Codes
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            {savedToast ? (
              <>
                <Check className="w-3.5 h-3.5" /> Saved!
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving..." : "Save Rotation"}
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {[1, 2, 3, 4, 5, 6, 7].map((day) => {
          const rec = passcodes.find((p) => p.dayNumber === day);
          const isToday = day === currentDay;
          return (
            <div
              key={day}
              className={`p-3 rounded-xl border text-center transition-all ${
                isToday
                  ? "bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-500/20"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                <span>Day {day}</span>
                {isToday && (
                  <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[10px]">
                    TODAY
                  </span>
                )}
              </div>
              <input
                type="text"
                maxLength={4}
                value={codes[day] ?? ""}
                onChange={(e) =>
                  setCodes((prev) => ({
                    ...prev,
                    [day]: e.target.value.replace(/\D/g, "").slice(0, 4),
                  }))
                }
                className="w-full text-center font-mono text-lg font-black tracking-widest py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="text-[11px] text-slate-500 mt-1.5">
                {rec?.earnedMinutes ? `${rec.earnedMinutes}m earned` : "0m earned"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

