"use client";

import React, { useState } from "react";
import { AlertTriangle, Unlock, PhoneCall } from "lucide-react";

interface BypassButtonProps {
  familyCode: string;
  todayPasscode: string;
  alreadyBypassed: boolean;
  onBypassed: () => void;
}

export function BypassButton({
  familyCode,
  todayPasscode,
  alreadyBypassed,
  onBypassed,
}: BypassButtonProps) {
  const [loading, setLoading] = useState(false);
  const [revealedCode, setRevealedCode] = useState<string | null>(
    alreadyBypassed ? todayPasscode : null
  );
  const [reason, setReason] = useState("Busy on an urgent work call");

  const handleEmergencyUnlock = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bypass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode,
          reason,
        }),
      });
      const data = await res.json();
      if (data.passcode) {
        setRevealedCode(data.passcode);
        onBypassed();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-amber-50/90 rounded-2xl border-2 border-amber-300 p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-200 text-amber-900">
              Parental Fatigue Guardrail (PBR Tracker)
            </span>
            <h3 className="text-base font-black text-slate-900 mt-1">
              Emergency Unlock (Bypass Rules)
            </h3>
            <p className="text-xs text-slate-600">
              In an urgent meeting? Reveal today&apos;s code immediately without waiting for quests. Automatically logs{" "}
              <code className="font-mono font-bold text-amber-900">
                parentBypassed = true
              </code>{" "}
              in telemetry.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional reason (e.g., Client Zoom call at 17:30)"
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-xs text-slate-800"
        />

        <button
          type="button"
          disabled={loading}
          onClick={handleEmergencyUnlock}
          className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow transition-all shrink-0"
        >
          <Unlock className="w-4 h-4" />
          {loading
            ? "Unlocking..."
            : "Unlock Without Quests (Busy/Call)"}
        </button>
      </div>

      {(revealedCode || alreadyBypassed) && (
        <div className="mt-4 p-4 rounded-xl bg-white border border-amber-300 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-amber-900 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Emergency Bypass active for today (logged to PBR telemetry). Child tablet is now unlocked:
            </span>
          </div>
          <span className="font-mono text-2xl font-black tracking-widest text-slate-900 bg-amber-100 px-3.5 py-1 rounded-lg border border-amber-300">
            {revealedCode ?? todayPasscode}
          </span>
        </div>
      )}
    </div>
  );
}

