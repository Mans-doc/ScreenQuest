"use client";

import React, { useState } from "react";
import { CreditCard, CheckCircle2, Sparkles, ShieldCheck } from "lucide-react";

interface WtpOfferModalProps {
  familyCode: string;
  wtpCommitted: boolean;
  wtpPlan: string | null;
  onUpdated: () => void;
}

const PLANS = [
  {
    id: "1,000 KZT 2-Week Pilot Deposit",
    title: "2-Week Pilot Extension Deposit",
    price: "1,000 KZT",
    period: "one-time deposit",
    desc: "Extend automated quest-to-passcode rotation + live moderator verification for 14 more days.",
  },
  {
    id: "3,500 KZT/month Unlimited Family Plan",
    title: "Unlimited Family Referee Plan",
    price: "3,500 KZT",
    period: "per month",
    desc: "Full Grade 2–4 curriculum, instant AI + human verification, up to 3 kids, and Kaspi QR billing.",
  },
];

export function WtpOfferModal({
  familyCode,
  wtpCommitted,
  wtpPlan,
  onUpdated,
}: WtpOfferModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<string>(
    wtpPlan ?? PLANS[1].id
  );
  const [saving, setSaving] = useState(false);

  const handleCommit = async (commitState: boolean) => {
    setSaving(true);
    try {
      await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode,
          wtpCommitted: commitState,
          wtpPlan: commitState ? selectedPlan : null,
        }),
      });
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-lg border border-indigo-400/30">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-black">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
              Day 7 Willingness-To-Pay (WTP) Validation
            </span>
            <h3 className="text-lg font-black mt-1">
              Continue ScreenQuest After the 7-Day Pilot?
            </h3>
          </div>
        </div>

        {wtpCommitted && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-extrabold">
            <CheckCircle2 className="w-4 h-4" />
            Committed: {wtpPlan}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
        {PLANS.map((plan) => {
          const active = selectedPlan === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlan(plan.id)}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                active
                  ? "bg-indigo-600/30 border-amber-400 shadow-md"
                  : "bg-white/5 border-white/15 hover:border-white/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-white">
                  {plan.title}
                </span>
                <span className="text-lg font-black text-amber-300">
                  {plan.price}
                </span>
              </div>
              <div className="text-[11px] text-indigo-200 mb-2">
                {plan.period}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {plan.desc}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-1.5 text-xs text-indigo-200">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Records real commercial WTP commitment in `/admin` telemetry</span>
        </div>

        <div className="flex items-center gap-2.5">
          {wtpCommitted && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleCommit(false)}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200"
            >
              Cancel Commitment
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleCommit(true)}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            {saving
              ? "Recording..."
              : wtpCommitted
              ? "Update Selected Plan"
              : `Confirm ${selectedPlan.split(" ")[0]} KZT Commitment`}
          </button>
        </div>
      </div>
    </div>
  );
}

