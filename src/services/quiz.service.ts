import { QUESTION_BANK, QuizQuestionItem } from "@/data/questionBank";

export interface QuizQuestionResult {
  questionIndex: number;
  prompt: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizGradeResult {
  score: number;
  total: number;
  passed: boolean;
  status: "APPROVED" | "REJECTED";
  rewardMinutes: number;
  results: QuizQuestionResult[];
}

export const QUIZ_PASS_THRESHOLD = 4;
export const QUIZ_REWARD_MINUTES = 20;

export function getQuestionsForGradeAndDay(
  grade: number,
  dayNumber: number
): QuizQuestionItem[] {
  const normalizedGrade = [2, 3, 4].includes(grade) ? grade : 3;
  const normalizedDay = Math.min(7, Math.max(1, dayNumber));
  return QUESTION_BANK.filter(
    (q) => q.grade === normalizedGrade && q.dayNumber === normalizedDay
  ).sort((a, b) => a.questionIndex - b.questionIndex);
}

export function gradeQuizSubmission(
  questions: Pick<
    QuizQuestionItem,
    "questionIndex" | "prompt" | "correctIndex" | "explanation"
  >[],
  selectedIndices: number[]
): QuizGradeResult {
  if (questions.length === 0) {
    throw new Error("Quiz must contain at least 1 question");
  }

  const results: QuizQuestionResult[] = questions.map((q, idx) => {
    const selectedIndex =
      typeof selectedIndices[idx] === "number" ? selectedIndices[idx] : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    return {
      questionIndex: q.questionIndex,
      prompt: q.prompt,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const score = results.filter((r) => r.isCorrect).length;
  const total = questions.length;
  const passed = score >= QUIZ_PASS_THRESHOLD;

  return {
    score,
    total,
    passed,
    status: passed ? "APPROVED" : "REJECTED",
    rewardMinutes: passed ? QUIZ_REWARD_MINUTES : 0,
    results,
  };
}

