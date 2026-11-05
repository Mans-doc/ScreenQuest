"use client";

import React, { useState } from "react";
import { Camera, Upload, Sparkles, Send } from "lucide-react";

interface PhotoUploaderProps {
  familyCode: string;
  onSubmitted: () => void;
}

const SAMPLE_CLEAN_DESK_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
      <rect width="600" height="360" fill="#f0fdf4"/>
      <rect x="40" y="210" width="520" height="22" rx="6" fill="#92400e"/>
      <rect x="75" y="232" width="22" height="110" fill="#78350f"/>
      <rect x="503" y="232" width="22" height="110" fill="#78350f"/>
      <rect x="100" y="160" width="95" height="50" rx="5" fill="#2563eb"/>
      <rect x="240" y="120" width="120" height="75" rx="8" fill="#0f172a"/>
      <circle cx="450" cy="180" r="24" fill="#eab308"/>
      <text x="300" y="65" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="bold" fill="#166534">Clean Study Desk Snapshot</text>
      <text x="300" y="92" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#15803d">Pencils organized &amp; books stacked neatly</text>
    </svg>`
  );

export function PhotoUploader({ familyCode, onSubmitted }: PhotoUploaderProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        // Resize client-side to max 800px width as specified in QUEST_ENGINE.md
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setPreviewUrl(canvas.toDataURL("image/jpeg", 0.8));
        } else {
          setPreviewUrl(ev.target?.result as string);
        }
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!previewUrl) return;
    setSubmitting(true);
    try {
      await fetch("/api/quests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode,
          type: "DESK_PHOTO",
          mediaDataUrl: previewUrl,
          notes: "Clean study desk photo uploaded by child",
        }),
      });
      setPreviewUrl(null);
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 p-4 rounded-2xl bg-emerald-50/80 border-2 border-emerald-200 space-y-3 text-slate-900">
      {!previewUrl ? (
        <div className="flex flex-wrap gap-2.5">
          <label className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow">
            <Camera className="w-4 h-4" />
            <span>Snap / Upload Desk Photo</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setPreviewUrl(SAMPLE_CLEAN_DESK_SVG)}
            className="py-3 px-3.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            Use Demo Desk Photo
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border-2 border-emerald-300 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Clean study desk preview"
              className="w-full h-40 object-cover"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Uploading..." : "Submit Desk Photo (+10 Min)"}
            </button>
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="px-3.5 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              Change
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

