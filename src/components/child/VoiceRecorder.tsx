"use client";

import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Send, Sparkles, CheckCircle2, Volume2 } from "lucide-react";

interface VoiceRecorderProps {
  familyCode: string;
  onSubmitted: () => void;
}

const SIMULATED_AUDIO_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

export function VoiceRecorder({ familyCode, onSubmitted }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [bookNote, setBookNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          setAudioDataUrl(reader.result as string);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);

      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev >= 29) {
            stopRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setMicError(
        "Microphone unavailable on this device — using simulated 30s reading voice summary!"
      );
      setSeconds(30);
      setAudioDataUrl(SIMULATED_AUDIO_WAV);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleUseSimulatedVoice = () => {
    setSeconds(30);
    setAudioDataUrl(SIMULATED_AUDIO_WAV);
    if (!bookNote) {
      setBookNote("Read 10 pages of Charlie and the Chocolate Factory!");
    }
  };

  const handleSubmit = async () => {
    if (!audioDataUrl) return;
    setSubmitting(true);
    try {
      await fetch("/api/quests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode,
          type: "READING_VOICE",
          mediaDataUrl: audioDataUrl,
          notes:
            bookNote.trim() ||
            `30s reading voice summary (${seconds}s recorded)`,
        }),
      });
      setAudioDataUrl(null);
      setSeconds(0);
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  const progressPercent = Math.min(100, Math.round((seconds / 30) * 100));

  return (
    <div className="mt-4 p-4 rounded-2xl bg-indigo-50/80 border-2 border-indigo-200 space-y-3 text-slate-900">
      <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
        <span>30-Second Voice Summary Progress</span>
        <span>{seconds}s / 30s</span>
      </div>

      {/* 30-second progress bar */}
      <div className="w-full h-3 bg-indigo-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <input
        type="text"
        value={bookNote}
        onChange={(e) => setBookNote(e.target.value)}
        placeholder="Which book did you read 10 pages of today? (Optional)"
        className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      {micError && (
        <p className="text-xs text-amber-800 bg-amber-100 px-3 py-1.5 rounded-lg">
          {micError}
        </p>
      )}

      {!audioDataUrl ? (
        <div className="flex flex-wrap gap-2.5">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow"
            >
              <Mic className="w-4 h-4" />
              Record 30s Summary
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 animate-pulse shadow"
            >
              <Square className="w-4 h-4" />
              Stop Recording ({seconds}s)
            </button>
          )}

          <button
            type="button"
            onClick={handleUseSimulatedVoice}
            className="py-3 px-3.5 rounded-xl bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-300 font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            Simulate 30s Audio (Desktop Demo)
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-indigo-200">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <Volume2 className="w-4 h-4" /> Voice Note Ready ({seconds}s)
            </span>
            <audio controls src={audioDataUrl} className="h-8 max-w-[180px]" />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Sending to Referee..." : "Submit for +20 Min"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAudioDataUrl(null);
                setSeconds(0);
              }}
              className="px-3.5 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs"
            >
              Redo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

