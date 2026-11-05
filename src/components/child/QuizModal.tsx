"use client";

import React, { useState } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  XCircle,
  Brain,
  Sparkles,
  RotateCcw,
  X,
  ArrowRight,
} from "lucide-react";

interface QuestionItem {
  id: string;
  questionIndex: number;
  subject: "MATH" | "ENGLISH";
  prompt: string;
  options: string[];
}

interface GradeFeedbackItem {
  questionIndex: number;
  prompt: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface QuizGradeResponse {
  score: number;
  total: number;
  passed: boolean;
  status: "APPROVED" | "REJECTED";
  rewardMinutes: number;
  results: GradeFeedbackItem[];
}

interface QuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  familyCode: string;
  childGrade: number;
  questions: QuestionItem[];
  onCompleted: () => void;
}

export function QuizModal({
  isOpen,
  onClose,
  familyCode,
  childGrade,
  questions,
  onCompleted,
}: QuizModalProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>(
    Array(questions.length || 5).fill(-1)
  );
  const [submitting, setSubmitting] = useState(false);
  const [gradeResult, setGradeResult] = useState<QuizGradeResponse | null>(
    null
  );

  if (!isOpen) return null;

  const allAnswered =
    questions.length > 0 &&
    questions.every((_, idx) => selectedIndices[idx] !== -1);

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (gradeResult) return;
    setSelectedIndices((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  };

  const handleSubmitQuiz = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/quests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode,
          type: "QUIZ",
          selectedIndices,
        }),
      });
      const data = await res.json();
      if (data.gradeResult) {
        setGradeResult(data.gradeResult);
        if (data.gradeResult.passed) {
          try {
            confetti({
              particleCount: 110,
              spread: 80,
              origin: { y: 0.6 },
            });
          } catch {
            // ignore
          }
          onCompleted();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setGradeResult(null);
    setSelectedIndices(Array(questions.length || 5).fill(-1));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border-4 border-indigo-500 p-6 md:p-8 text-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Brain className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-slate-900">
                Grade {childGrade} Math &amp; English Challenge
              </h2>
              <p className="text-xs md:text-sm text-slate-600">
                Score at least <strong>4 out of 5</strong> to auto-unlock{" "}
                <strong className="text-indigo-600">+20 minutes</strong> immediately!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
            aria-label="Close quiz modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Result Banner if Graded */}
        {gradeResult && (
          <div
            className={`mt-5 p-5 rounded-2xl border-2 flex flex-col md:flex-row items-center justify-between gap-4 ${
              gradeResult.passed
                ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                : "bg-amber-50 border-amber-400 text-amber-950"
            }`}
          >
            <div className="flex items-center gap-3.5">
              {gradeResult.passed ? (
                <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-10 h-10 text-amber-600 shrink-0" />
              )}
              <div>
                <h3 className="text-lg font-black">
                  {gradeResult.passed
                    ? `Awesome! You scored ${gradeResult.score}/${gradeResult.total} — +20 Minutes Unlocked!`
                    : `Almost there! You scored ${gradeResult.score}/${gradeResult.total} (Need 4/5 to pass)`}
                </h3>
                <p className="text-sm">
                  {gradeResult.passed
                    ? "Your 4-digit tablet passcode is now unlocked in the Vault!"
                    : "Read the friendly hints below and click Try Again to earn your +20 minutes."}
                </p>
              </div>
            </div>

            {gradeResult.passed ? (
              <button
                onClick={onClose}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shrink-0 shadow-md"
              >
                See My Passcode!
              </button>
            ) : (
              <button
                onClick={handleRetry}
                className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-sm inline-flex items-center gap-2 shrink-0 shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
                Try Again Now
              </button>
            )}
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-6 mt-6">
          {questions.map((q, qIdx) => {
            const feedback = gradeResult?.results[qIdx];
            return (
              <div
                key={q.id}
                className="p-5 rounded-2xl bg-slate-50 border-2 border-slate-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                      q.subject === "MATH"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-purple-100 text-purple-800"
                    }`}
                  >
                    Question {q.questionIndex} • {q.subject}
                  </span>
                  {feedback && (
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        feedback.isCorrect
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {feedback.isCorrect ? "✓ Correct!" : "✗ Check Hint Below"}
                    </span>
                  )}
                </div>

                <p className="text-base md:text-lg font-bold text-slate-900 mb-4">
                  {q.prompt}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = selectedIndices[qIdx] === optIdx;
                    let btnStyle =
                      "bg-white border-slate-300 text-slate-800 hover:border-indigo-400";

                    if (feedback) {
                      if (optIdx === feedback.correctIndex) {
                        btnStyle =
                          "bg-emerald-100 border-emerald-500 text-emerald-950 font-bold";
                      } else if (isSelected && !feedback.isCorrect) {
                        btnStyle =
                          "bg-rose-100 border-rose-400 text-rose-900 line-through";
                      }
                    } else if (isSelected) {
                      btnStyle =
                        "bg-indigo-600 border-indigo-600 text-white font-bold shadow-md";
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(qIdx, optIdx)}
                        className={`p-4 rounded-xl border-2 text-left text-base transition-all flex items-center gap-3 ${btnStyle}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                            isSelected && !feedback
                              ? "bg-white text-indigo-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <div className="mt-3 p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs md:text-sm text-indigo-950">
                    <strong>Explanation:</strong> {feedback.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Submit Button */}
        {!gradeResult && (
          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
            <span className="text-sm text-slate-600 font-medium">
              Answered{" "}
              <strong>
                {selectedIndices.filter((i) => i !== -1).length} of{" "}
                {questions.length}
              </strong>{" "}
              questions
            </span>
            <button
              type="button"
              disabled={!allAnswered || submitting}
              onClick={handleSubmitQuiz}
              className="px-8 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-base inline-flex items-center gap-2 shadow-lg transition-all"
            >
              <Sparkles className="w-5 h-5" />
              {submitting ? "Grading Quiz..." : "Check My Answers (+20 min)"}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

