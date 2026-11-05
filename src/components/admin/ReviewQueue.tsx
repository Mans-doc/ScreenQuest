"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  RotateCcw,
  Mic,
  Camera,
  ShieldCheck,
  Clock,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { formatAlmatyTime } from "@/lib/timezone";

export interface QueueSubmissionItem {
  id: string;
  familyId: string;
  dayNumber: number;
  type: "READING_VOICE" | "DESK_PHOTO" | "QUIZ";
  status: "PENDING" | "APPROVED" | "REJECTED";
  mediaDataUrl: string | null;
  notes: string | null;
  rewardMinutes: number;
  submittedAt: string;
  verifiedAt: string | null;
  family: {
    code: string;
    parentName: string;
    childName: string;
    childGrade: number;
  };
}

interface ReviewQueueProps {
  pendingQueue: QueueSubmissionItem[];
  recentlyVerified: QueueSubmissionItem[];
  onVerified: () => void;
}

export function ReviewQueue({
  pendingQueue,
  recentlyVerified,
  onVerified,
}: ReviewQueueProps) {
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleAction = async (
    submissionId: string,
    action: "APPROVE" | "REJECT"
  ) => {
    setProcessingId(submissionId);
    try {
      await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          action,
          feedbackNote:
            action === "REJECT"
              ? "Moderator requested a clearer recording/photo — please redo!"
              : undefined,
        }),
      });
      onVerified();
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-black text-slate-900">
              Live Moderator Verification Queue
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
              {pendingQueue.length} Pending
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Approving a quest unlocks the child&apos;s tablet passcode within 5 seconds and wipes raw media for privacy.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Privacy-by-Design: Media Auto-Deleted on Verify
        </div>
      </div>

      {pendingQueue.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <div className="text-sm font-bold text-slate-800">
            All Voice &amp; Photo Submissions Verified!
          </div>
          <p className="text-xs text-slate-500">
            Submit a new Reading Voice Summary or Clean Desk Photo from any{" "}
            <code className="font-mono font-bold text-indigo-600">
              /child/[code]
            </code>{" "}
            portal to test real-time approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingQueue.map((item) => {
            const isVoice = item.type === "READING_VOICE";
            const busy = processingId === item.id;
            return (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-slate-50 border-2 border-amber-300 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold ${
                        isVoice
                          ? "bg-purple-100 text-purple-900"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {isVoice ? (
                        <>
                          <Mic className="w-3.5 h-3.5" /> Reading Voice (+20m)
                        </>
                      ) : (
                        <>
                          <Camera className="w-3.5 h-3.5" /> Clean Desk Photo (+
                          {item.rewardMinutes}m)
                        </>
                      )}
                    </span>

                    <Link
                      href={`/child/${item.family.code}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
                    >
                      Open {item.family.childName}&apos;s Tablet{" "}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>

                  <div>
                    <div className="text-sm font-black text-slate-900">
                      {item.family.childName} (Grade {item.family.childGrade}) •{" "}
                      <span className="font-mono text-indigo-600">
                        {item.family.code}
                      </span>{" "}
                      • Day {item.dayNumber}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      Submitted {formatAlmatyTime(item.submittedAt, false)}
                    </div>
                  </div>

                  {item.notes && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
                      <strong>Summary / Note:</strong> {item.notes}
                    </div>
                  )}

                  {/* Media Preview (Audio or Image) */}
                  {item.mediaDataUrl && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      {isVoice ? (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-500">
                            30-Second Voice Recording Preview:
                          </span>
                          <audio
                            controls
                            src={item.mediaDataUrl}
                            className="w-full h-9"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-500">
                            Submitted Study Desk Snapshot:
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.mediaDataUrl}
                            alt="Child study desk submission"
                            className="w-full h-36 object-cover rounded-lg border border-slate-200"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* One-Click Moderator Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction(item.id, "APPROVE")}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {busy ? "Approving..." : `Approve (+20m)`}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction(item.id, "REJECT")}
                    className="py-3 px-4 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-900 font-black text-xs inline-flex items-center justify-center gap-1.5 transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Ask to Redo
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Privacy Audit Log of Recently Verified Quests */}
      {recentlyVerified.length > 0 && (
        <div className="pt-4 border-t border-slate-100">
          <div className="text-xs font-bold text-slate-500 mb-2">
            Recent Verifications &amp; Privacy Wipe Audit Log:
          </div>
          <div className="flex flex-wrap gap-2">
            {recentlyVerified.slice(0, 5).map((v) => (
              <span
                key={v.id}
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200"
              >
                <strong>{v.family.childName}</strong> ({v.type}) →{" "}
                <span
                  className={
                    v.status === "APPROVED"
                      ? "text-emerald-700 font-bold"
                      : "text-rose-700 font-bold"
                  }
                >
                  {v.status}
                </span>{" "}
                •{" "}
                <span className="text-slate-500">
                  mediaDataUrl={v.mediaDataUrl === null ? "NULL (Wiped)" : "Present"}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

