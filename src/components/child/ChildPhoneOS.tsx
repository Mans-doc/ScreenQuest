"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import Link from "next/link";
import {
  Lock,
  Unlock,
  Sparkles,
  Brain,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Gamepad2,
  ShieldAlert,
  Wifi,
  BatteryCharging,
  Volume2,
  Delete,
  Smartphone,
  Maximize2,
  Minimize2,
  Play,
  Trophy,
  Users,
  Shield,
  ArrowLeft,
} from "lucide-react";
import { QuizModal } from "@/components/child/QuizModal";
import { VoiceRecorder } from "@/components/child/VoiceRecorder";
import { PhotoUploader } from "@/components/child/PhotoUploader";

interface QuestSubmission {
  id: string;
  dayNumber: number;
  type: "QUIZ" | "READING_VOICE" | "DESK_PHOTO";
  status: "PENDING" | "APPROVED" | "REJECTED";
  score: number | null;
  notes: string | null;
  rewardMinutes: number;
}

interface FamilyPortalData {
  family: {
    id: string;
    code: string;
    parentName: string;
    childName: string;
    childGrade: number;
    currentDay: number;
  };
  currentDay: number;
  timerStatus: {
    isUnlocked: boolean;
    displayPasscode: string;
    earnedMinutes: number;
    remainingSeconds: number;
    isExpired: boolean;
    isLowTimeWarning: boolean;
  };
  todayPasscode: {
    passcode: string;
    earnedMinutes: number;
  };
  todayLog: {
    parentBypassed: boolean;
    conflictFreeExit: boolean;
  } | null;
  todaySubmissions: QuestSubmission[];
  questions: Array<{
    id: string;
    questionIndex: number;
    subject: "MATH" | "ENGLISH";
    prompt: string;
    options: string[];
  }>;
}

const ALL_FAMILY_CODES = [
  { code: "ASEL01", child: "Alikhan (3 кл.)" },
  { code: "NURL02", child: "Sanzhar (4 кл.)" },
  { code: "MADI03", child: "Amina (2 кл.)" },
  { code: "YERL04", child: "Timur (4 кл.)" },
  { code: "DINA05", child: "Ayaulym (3 кл.)" },
  { code: "AIGE06", child: "Miras (2 кл.)" },
  { code: "DAUR07", child: "Nursultan (3 кл.)" },
  { code: "SAUL08", child: "Inkar (4 кл.)" },
];

export function ChildPhoneOS({ initialCode = "ASEL01" }: { initialCode?: string }) {
  const [familyCode, setFamilyCode] = useState(initialCode.toUpperCase());
  const [data, setData] = useState<FamilyPortalData | null>(null);
  const [activeTab, setActiveTab] = useState<"QUESTS" | "LOCKSCREEN" | "APPS" | "PROFILE">("QUESTS");
  const [fullScreenMode, setFullScreenMode] = useState(false);

  // Phone Lock Screen PIN entry state
  const [enteredPin, setEnteredPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [phonePinUnlocked, setPhonePinUnlocked] = useState(false);

  // Live countdown seconds (with ability to simulate 5-min warning or 00:00 expiration)
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [simOverrideSeconds, setSimOverrideSeconds] = useState<number | null>(null);

  // Active opened app inside the phone
  const [openedApp, setOpenedApp] = useState<string | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [starPos, setStarPos] = useState({ top: 35, left: 45 });

  // Quiz modal
  const [quizOpen, setQuizOpen] = useState(false);
  const prevMinutesRef = useRef(0);

  const fetchPhoneState = useCallback(async () => {
    try {
      const res = await fetch(`/api/family/${familyCode}`, { cache: "no-store" });
      if (res.ok) {
        const json: FamilyPortalData = await res.json();
        setData(json);
        if (simOverrideSeconds === null) {
          setSecondsLeft(json.timerStatus.remainingSeconds);
        }
        if (
          json.timerStatus.earnedMinutes > prevMinutesRef.current &&
          prevMinutesRef.current > 0
        ) {
          try {
            confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
          } catch {
            // ignore
          }
        }
        prevMinutesRef.current = json.timerStatus.earnedMinutes;
      }
    } catch {
      // ignore network error during poll
    }
  }, [familyCode, simOverrideSeconds]);

  useEffect(() => {
    fetchPhoneState();
    const timer = setInterval(fetchPhoneState, 4000);
    return () => clearInterval(timer);
  }, [fetchPhoneState]);

  // 1-second countdown ticker
  useEffect(() => {
    if (!data?.timerStatus.isUnlocked || secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Time expired -> automatically lock phone apps!
          setPhonePinUnlocked(false);
          setOpenedApp(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [data?.timerStatus.isUnlocked, secondsLeft]);

  const handlePinDigit = (digit: string) => {
    if (!data) return;
    setPinError(null);
    if (enteredPin.length >= 4) return;

    const nextPin = enteredPin + digit;
    setEnteredPin(nextPin);

    if (nextPin.length === 4) {
      if (!data.timerStatus.isUnlocked) {
        setPinError("Сначала выполни хотя бы 1 квест во вкладке «Квесты», чтобы активировать код!");
        setTimeout(() => setEnteredPin(""), 900);
        return;
      }

      if (secondsLeft <= 0) {
        setPinError("Экранное время (00:00) закончилось! Выполни ещё квест, чтобы добавить минуты.");
        setTimeout(() => setEnteredPin(""), 900);
        return;
      }

      if (nextPin === data.todayPasscode.passcode) {
        setPhonePinUnlocked(true);
        setEnteredPin("");
        try {
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.5 } });
        } catch {
          // ignore
        }
        setActiveTab("APPS");
      } else {
        setPinError(`Неверный PIN! Подсказка: твой код сегодня — ${data.todayPasscode.passcode}`);
        setTimeout(() => setEnteredPin(""), 900);
      }
    }
  };

  const handleSwitchDay = async (day: number) => {
    setSimOverrideSeconds(null);
    setPhonePinUnlocked(false);
    setOpenedApp(null);
    await fetch(`/api/family/${familyCode}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentDay: day }),
    });
    fetchPhoneState();
  };

  const handleCatchStar = () => {
    setGameScore((s) => s + 10);
    setStarPos({
      top: Math.floor(15 + Math.random() * 65),
      left: Math.floor(12 + Math.random() * 72),
    });
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <Smartphone className="w-12 h-12 text-indigo-400 animate-pulse mx-auto" />
          <p className="text-base font-bold">Загрузка мобильного приложения ScreenQuest OS...</p>
        </div>
      </div>
    );
  }

  const isVaultUnlocked = data.timerStatus.isUnlocked && secondsLeft > 0;
  const isLowTimeWarning = isVaultUnlocked && secondsLeft <= 300;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTimer = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const quizSub = data.todaySubmissions.find((s) => s.type === "QUIZ");
  const voiceSub = data.todaySubmissions.find((s) => s.type === "READING_VOICE");
  const photoSub = data.todaySubmissions.find((s) => s.type === "DESK_PHOTO");

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-start py-0 md:py-6 px-0 md:px-4">
      {/* Top Desktop Control Bar (Hidden in Full-Screen Phone Mode) */}
      {!fullScreenMode && (
        <div className="w-full max-w-4xl mb-4 px-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> На главную
            </Link>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 font-semibold">
              Детский Смартфон: <strong>{data.family.childName}</strong> ({data.family.code})
            </span>
          </div>

          {/* Demo Timer Controls for Instant Testing */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSimOverrideSeconds(240);
                setSecondsLeft(240);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 font-bold"
            >
              ⚡ Тест: Осталось 4 мин
            </button>
            <button
              type="button"
              onClick={() => {
                setSimOverrideSeconds(0);
                setSecondsLeft(0);
                setPhonePinUnlocked(false);
                setOpenedApp(null);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 font-bold"
            >
              🔒 Тест: 00:00 (Стоп-экран)
            </button>
            <button
              type="button"
              onClick={() => setFullScreenMode(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-1"
            >
              <Maximize2 className="w-3.5 h-3.5" /> На весь экран
            </button>
          </div>
        </div>
      )}

      {/* Smartphone Hardware Frame (or Full-Screen on mobile) */}
      <div
        className={`relative bg-slate-900 flex flex-col justify-between overflow-hidden transition-all ${
          fullScreenMode
            ? "w-full min-h-screen rounded-none border-0"
            : "w-full max-w-[430px] min-h-[840px] max-h-[890px] md:rounded-[48px] md:border-[10px] md:border-slate-800 shadow-2xl shadow-indigo-500/20"
        }`}
      >
        {/* Phone Top Status Bar + Dynamic Island */}
        <div className="bg-slate-950/90 backdrop-blur px-5 pt-3 pb-2.5 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-2">
            <span>19:45 Almaty</span>
            {fullScreenMode && (
              <button
                type="button"
                onClick={() => setFullScreenMode(false)}
                className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 inline-flex items-center gap-1"
              >
                <Minimize2 className="w-3 h-3" /> Рамка
              </button>
            )}
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" />
              <span>5G</span>
              <BatteryCharging className="w-4 h-4 text-emerald-400" />
            </div>
          </div>

          {/* Dynamic Island Timer & Passcode Pill */}
          <div
            className={`w-full rounded-2xl px-3.5 py-2 flex items-center justify-between text-xs font-extrabold transition-all ${
              isLowTimeWarning
                ? "bg-amber-400 text-slate-950 animate-pulse"
                : isVaultUnlocked
                ? "bg-emerald-500/20 border border-emerald-400/50 text-emerald-200"
                : "bg-slate-800/90 border border-white/10 text-slate-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {isVaultUnlocked ? (
                <Unlock className="w-4 h-4 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>
                {isVaultUnlocked
                  ? `Код: ${data.todayPasscode.passcode}`
                  : "Код закрыт (Выполни квест)"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-sm font-black">
              <Clock className="w-3.5 h-3.5" />
              <span>{isVaultUnlocked ? formattedTimer : "00:00"}</span>
            </div>
          </div>

          {isLowTimeWarning && (
            <div className="mt-1.5 text-[11px] font-bold text-amber-300 flex items-center justify-center gap-1">
              <Volume2 className="w-3.5 h-3.5" /> Осталось меньше 5 минут! Сохраняй игру спокойно.
            </div>
          )}
        </div>

        {/* Main Scrollable Phone Screen Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-slate-900 via-indigo-950/60 to-slate-950">
          {/* TAB 1: QUESTS (ScreenQuest App Home) */}
          {activeTab === "QUESTS" && (
            <div className="space-y-4">
              {/* Child Greeting & Vault Card */}
              <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-700 to-slate-900 p-4 shadow-lg border border-white/15">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-indigo-100">
                      День {data.currentDay} из 7 • {data.family.childGrade} класс
                    </span>
                    <h1 className="text-xl font-black mt-1">
                      Привет, {data.family.childName}! 👋
                    </h1>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-indigo-200 font-bold">
                      Заработано
                    </div>
                    <div className="text-xl font-black text-amber-300">
                      {data.timerStatus.earnedMinutes} мин
                    </div>
                  </div>
                </div>

                {/* 4-Digit Passcode Display inside App */}
                <div className="mt-3 p-3 rounded-2xl bg-slate-950/60 border border-white/15 text-center">
                  <div className="text-[11px] font-bold text-indigo-200 mb-1.5">
                    {isVaultUnlocked
                      ? "🎉 Твой 4-значный PIN-код телефона на сегодня:"
                      : "🔒 Сейф с PIN-кодом (выполни 1 квест, чтобы открыть):"}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    {(isVaultUnlocked
                      ? data.todayPasscode.passcode.split("")
                      : ["•", "•", "•", "•"]
                    ).map((d, i) => (
                      <div
                        key={i}
                        className={`w-12 h-14 rounded-xl flex items-center justify-center text-2xl font-black font-mono ${
                          isVaultUnlocked
                            ? "bg-white text-slate-950 border-2 border-emerald-400 shadow"
                            : "bg-slate-800 text-slate-500"
                        }`}
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  {isVaultUnlocked && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("LOCKSCREEN")}
                      className="mt-3 w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 shadow"
                    >
                      <Unlock className="w-4 h-4" />
                      Ввести код {data.todayPasscode.passcode} и открыть Игры →
                    </button>
                  )}
                </div>
              </div>

              {/* 3 Interactive Mobile Quests */}
              <div className="space-y-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-300 px-1">
                  Задания на сегодня (+50 минут максимум)
                </h2>

                {/* Quest 1: Quiz (+20m) */}
                <div className="rounded-2xl bg-white text-slate-900 p-4 shadow-md border-2 border-indigo-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Brain className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black">1. Квиз: Математика и Англ.</h3>
                        <p className="text-[11px] text-slate-500">
                          Ответь правильно на 4 из 5 вопросов
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black shrink-0">
                      +20 мин
                    </span>
                  </div>

                  <div className="mt-3">
                    {quizSub?.status === "APPROVED" ? (
                      <div className="py-2.5 px-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-black flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Выполнено ({quizSub.score}/5) • +20 минут начислено!
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuizOpen(true)}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4" />
                        {quizSub?.status === "REJECTED"
                          ? "Попробовать квиз ещё раз"
                          : "Начать 5 вопросов (+20 мин)"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Quest 2: Voice Summary (+20m) */}
                <div className="rounded-2xl bg-white text-slate-900 p-4 shadow-md border-2 border-purple-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black">2. Чтение 10 страниц</h3>
                        <p className="text-[11px] text-slate-500">
                          Запиши 30-сек голосовой пересказ книги
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-black shrink-0">
                      +20 мин
                    </span>
                  </div>

                  {voiceSub?.status === "APPROVED" ? (
                    <div className="mt-3 py-2.5 px-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-black flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Одобрено модератором • +20 минут!
                    </div>
                  ) : voiceSub?.status === "PENDING" ? (
                    <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs">
                      <div className="font-black flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                        На проверке у цифрового рефери...
                      </div>
                      <p className="text-[11px] mt-1">
                        Как только в <strong>/admin</strong> нажмут Approve, телефон разблокируется автоматически!
                      </p>
                    </div>
                  ) : (
                    <VoiceRecorder
                      familyCode={data.family.code}
                      onSubmitted={fetchPhoneState}
                    />
                  )}
                </div>

                {/* Quest 3: Clean Desk Photo (+10m) */}
                <div className="rounded-2xl bg-white text-slate-900 p-4 shadow-md border-2 border-emerald-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <Camera className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black">3. Чистый рабочий стол</h3>
                        <p className="text-[11px] text-slate-500">
                          Сфотографируй убранный стол с тетрадями
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black shrink-0">
                      +10 мин
                    </span>
                  </div>

                  {photoSub?.status === "APPROVED" ? (
                    <div className="mt-3 py-2.5 px-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-black flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Фото стола одобрено • +10 минут!
                    </div>
                  ) : photoSub?.status === "PENDING" ? (
                    <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs">
                      <div className="font-black flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                        Фото отправлено рефери — ждём подтверждения...
                      </div>
                    </div>
                  ) : (
                    <PhotoUploader
                      familyCode={data.family.code}
                      onSubmitted={fetchPhoneState}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PHONE OS PIN LOCK SCREEN */}
          {activeTab === "LOCKSCREEN" && (
            <div className="py-4 px-2 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
                {phonePinUnlocked ? (
                  <Unlock className="w-7 h-7 text-emerald-400" />
                ) : (
                  <Lock className="w-7 h-7 text-amber-400" />
                )}
              </div>

              <div>
                <h2 className="text-xl font-black">
                  {phonePinUnlocked
                    ? "Смартфон Разблокирован!"
                    : "Введи 4-значный код ScreenQuest"}
                </h2>
                <p className="text-xs text-indigo-200 mt-1">
                  {isVaultUnlocked
                    ? `Твой открытый код на День ${data.currentDay}: ${data.todayPasscode.passcode}`
                    : "Сначала выполни квест, чтобы узнать секретный код на сегодня"}
                </p>
              </div>

              {/* 4 PIN Dots */}
              <div className="flex items-center justify-center gap-4 my-2">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = enteredPin.length > idx;
                  return (
                    <div
                      key={idx}
                      className={`w-5 h-5 rounded-full border-2 transition-all ${
                        filled
                          ? "bg-amber-400 border-amber-400 scale-110"
                          : "border-white/40 bg-transparent"
                      }`}
                    />
                  );
                })}
              </div>

              {pinError && (
                <div className="px-4 py-2.5 rounded-xl bg-rose-500/25 border border-rose-400 text-rose-100 text-xs font-bold max-w-xs">
                  {pinError}
                </div>
              )}

              {/* Tactile Phone Number Pad */}
              <div className="grid grid-cols-3 gap-3.5 w-full max-w-[280px] pt-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handlePinDigit(num)}
                    className="h-16 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 border border-white/15 text-2xl font-black text-white transition-all flex items-center justify-center shadow"
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setActiveTab("QUESTS")}
                  className="h-16 rounded-full bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/30 text-[11px] font-extrabold text-indigo-200 flex items-center justify-center"
                >
                  Квесты
                </button>
                <button
                  type="button"
                  onClick={() => handlePinDigit("0")}
                  className="h-16 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 border border-white/15 text-2xl font-black text-white transition-all flex items-center justify-center shadow"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setEnteredPin((p) => p.slice(0, -1))}
                  className="h-16 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 border border-white/15 text-white flex items-center justify-center"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: PHONE HOME SCREEN & GAMES (Unlocked or Blocked by OS Shield) */}
          {activeTab === "APPS" && (
            <div className="space-y-4">
              {!isVaultUnlocked ? (
                /* OS Blocker Shield when time is 00:00 or no quests done */
                <div className="rounded-3xl bg-slate-900/95 border-2 border-rose-500/50 p-6 text-center space-y-4 my-4 shadow-xl">
                  <div className="w-16 h-16 rounded-3xl bg-rose-500/20 border border-rose-400/40 text-rose-400 flex items-center justify-center mx-auto">
                    <ShieldAlert className="w-9 h-9" />
                  </div>
                  <h2 className="text-xl font-black text-white">
                    Игры и Видео Заблокированы
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Экранное время сейчас <strong>00:00</strong>. ScreenQuest — твой честный цифровой рефери: выполни квест по математике, чтению или уборке стола, чтобы получить минуты!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("QUESTS")}
                    className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-lg"
                  >
                    Перейти к Квестам (+50 мин)
                  </button>
                </div>
              ) : !phonePinUnlocked ? (
                /* Prompt to enter the unlocked 4-digit PIN on the keypad */
                <div className="rounded-3xl bg-slate-900/95 border-2 border-amber-400/50 p-6 text-center space-y-4 my-4 shadow-xl">
                  <div className="w-16 h-16 rounded-3xl bg-amber-400/20 border border-amber-400 text-amber-300 flex items-center justify-center mx-auto">
                    <Lock className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-black text-white">
                    У тебя есть {formattedTimer} экранного времени!
                  </h2>
                  <p className="text-xs text-slate-300">
                    Введи свой сегодняшний PIN-код{" "}
                    <strong className="text-amber-300 font-mono text-sm">
                      {data.todayPasscode.passcode}
                    </strong>{" "}
                    на экране блокировки, чтобы открыть доступ к играм.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("LOCKSCREEN")}
                    className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
                  >
                    Ввести PIN-код ({data.todayPasscode.passcode})
                  </button>
                </div>
              ) : openedApp ? (
                /* Playable Mini-Game / App View Inside the Unlocked Phone */
                <div className="rounded-3xl bg-slate-900 border-2 border-emerald-400/50 p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm font-black">{openedApp}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenedApp(null)}
                      className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
                    >
                      На рабочий стол
                    </button>
                  </div>

                  {/* Interactive Star Catcher Mini-Game */}
                  <div className="relative h-64 rounded-2xl bg-gradient-to-b from-indigo-950 to-slate-950 border border-indigo-500/30 overflow-hidden p-4">
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-200">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-4 h-4 text-amber-400" /> Очки: {gameScore}
                      </span>
                      <span>Нажимай на звезду!</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCatchStar}
                      style={{ top: `${starPos.top}%`, left: `${starPos.left}%` }}
                      className="absolute w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 font-black text-2xl flex items-center justify-center shadow-lg shadow-amber-400/40 active:scale-90 transition-all"
                    >
                      ⭐
                    </button>
                  </div>

                  <p className="text-[11px] text-center text-slate-400">
                    Пока ты играешь, таймер вверху отсчитывает заработанные минуты ({formattedTimer}).
                  </p>
                </div>
              ) : (
                /* Unlocked Smartphone Home Screen with Kid Apps */
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-between">
                    <div className="text-xs">
                      <div className="font-black text-emerald-300">
                        🔓 Доступ к играм открыт!
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Нажми на любую игру ниже, чтобы запустить
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhonePinUnlocked(false)}
                      className="px-2.5 py-1.5 rounded-xl bg-white/10 text-[11px] font-bold"
                    >
                      Заблокировать
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3.5 pt-2">
                    {[
                      { name: "Star Catcher", emoji: "🚀", bg: "bg-indigo-600" },
                      { name: "Roblox", emoji: "🎲", bg: "bg-rose-600" },
                      { name: "Minecraft", emoji: "⛏️", bg: "bg-emerald-600" },
                      { name: "YouTube Kids", emoji: "▶️", bg: "bg-red-600" },
                      { name: "Brawl Stars", emoji: "⚡", bg: "bg-amber-500" },
                      { name: "Duolingo", emoji: "🦉", bg: "bg-green-600" },
                    ].map((app) => (
                      <button
                        key={app.name}
                        type="button"
                        onClick={() => setOpenedApp(app.name)}
                        className="p-3 rounded-2xl bg-white/5 hover:bg-white/15 border border-white/10 flex flex-col items-center gap-2 transition-transform active:scale-95"
                      >
                        <div
                          className={`w-14 h-14 rounded-2xl ${app.bg} flex items-center justify-center text-2xl shadow-lg`}
                        >
                          {app.emoji}
                        </div>
                        <span className="text-xs font-bold text-slate-200">
                          {app.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROFILE, FAMILY SWITCHER & PWA INSTALL GUIDE */}
          {activeTab === "PROFILE" && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
                <h3 className="text-sm font-black text-amber-300">
                  Выбрать профиль ребёнка (8 семей пилота)
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_FAMILY_CODES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setFamilyCode(item.code);
                        setSimOverrideSeconds(null);
                        setPhonePinUnlocked(false);
                        setOpenedApp(null);
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                        familyCode === item.code
                          ? "bg-indigo-600 border-amber-400 text-white font-black"
                          : "bg-slate-900 border-white/10 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <div className="font-mono text-[10px] text-indigo-300">
                        {item.code}
                      </div>
                      <div>{item.child}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pilot Day Switcher */}
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-300">
                  День пилота (1–7):
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleSwitchDay(d)}
                      className={`py-2 rounded-xl text-xs font-black ${
                        data.currentDay === d
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-900 text-slate-300 border border-white/10"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* How to install on real Android / iPhone */}
              <div className="rounded-2xl bg-indigo-950/70 border border-indigo-400/30 p-4 space-y-2 text-xs">
                <div className="font-black text-white flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-amber-400" />
                  Как установить как нативное приложение на телефон:
                </div>
                <p className="text-indigo-200 leading-relaxed">
                  • <strong>На iPhone / iPad (Safari):</strong> нажми кнопку{" "}
                  <em>«Поделиться»</em> → <strong>«На экран Домой»</strong>.
                  <br />• <strong>На Android (Chrome):</strong> нажми меню{" "}
                  <em>«⋮»</em> → <strong>«Установить приложение»</strong>.
                </p>
                <div className="pt-2 flex gap-2">
                  <Link
                    href={`/parent/${data.family.code}`}
                    className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-center font-bold text-white inline-flex items-center justify-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" /> Кабинет Родителя
                  </Link>
                  <Link
                    href="/admin"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-center font-bold text-emerald-200 border border-emerald-400/30 inline-flex items-center justify-center gap-1"
                  >
                    <Shield className="w-3.5 h-3.5" /> Админ-студия
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Smartphone Dock Navigation */}
        <nav className="bg-slate-950 border-t border-white/10 px-3 py-2.5 grid grid-cols-4 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("QUESTS")}
            className={`py-2 rounded-2xl flex flex-col items-center gap-1 text-[11px] font-bold transition-all ${
              activeTab === "QUESTS"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Квесты</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("LOCKSCREEN")}
            className={`py-2 rounded-2xl flex flex-col items-center gap-1 text-[11px] font-bold transition-all ${
              activeTab === "LOCKSCREEN"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>PIN-Код</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("APPS")}
            className={`py-2 rounded-2xl flex flex-col items-center gap-1 text-[11px] font-bold transition-all ${
              activeTab === "APPS"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Play className="w-4 h-4" />
            <span>Мои Игры</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("PROFILE")}
            className={`py-2 rounded-2xl flex flex-col items-center gap-1 text-[11px] font-bold transition-all ${
              activeTab === "PROFILE"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Профиль</span>
          </button>
        </nav>
      </div>

      {/* Interactive 5-Question Quiz Modal */}
      <QuizModal
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        familyCode={data.family.code}
        childGrade={data.family.childGrade}
        questions={data.questions}
        onCompleted={fetchPhoneState}
      />
    </div>
  );
}

