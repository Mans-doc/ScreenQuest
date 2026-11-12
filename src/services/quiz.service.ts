export type Question = { id: string; subject: 'Math' | 'English'; prompt: string; options: string[]; answer: number; explanation: string };
const words = [
  ['happy', 'glad', 'sad', 'tired', 'angry'], ['small', 'little', 'huge', 'tall', 'wide'],
  ['quick', 'fast', 'slow', 'late', 'still'], ['quiet', 'silent', 'loud', 'noisy', 'busy'],
  ['kind', 'caring', 'mean', 'cold', 'rough'], ['bright', 'shiny', 'dark', 'dull', 'dim'],
  ['brave', 'courageous', 'afraid', 'shy', 'sleepy'],
];
export function getQuiz(grade: number, day: number): Question[] {
  if (![2, 3, 4].includes(grade) || day < 1 || day > 7 || !Number.isInteger(day)) throw new Error('Invalid grade or pilot day');
  const a = grade * 5 + day, b = day + grade;
  const sums = grade === 2 ? [[a, b, '+'], [a + 10, b, '-'], [b, 2, '×']] : grade === 3 ? [[a, b, '+'], [b, 4, '×'], [b * 3, 3, '÷']] : [[a, b, '×'], [b * 8, 8, '÷'], [a * 3, b * 2, '-']];
  const math = sums.map(([x, y, op], i) => {
    const n = Number(x), m = Number(y);
    const answer = op === '+' ? n + m : op === '-' ? n - m : op === '×' ? n * m : n / m;
    const slot = (day + i) % 4;
    const options = [answer + 1, answer + 2, answer + 3, answer + 4].map(String); options[slot] = String(answer);
    return {id: `${grade}-${day}-${i}`, subject: 'Math' as const, prompt: `What is ${n} ${op} ${m}?`, options, answer: slot, explanation: `${n} ${op} ${m} = ${answer}.`};
  });
  const w = words[(day + grade - 3) % 7];
  const slot = day % 4; const opts = w.slice(2); opts.splice(slot, 0, w[1]);
  return [...math, {id: `${grade}-${day}-3`, subject: 'English', prompt: `Which word means the same as “${w[0]}”?`, options: opts, answer: slot, explanation: `“${w[0]}” and “${w[1]}” mean the same thing.`}, {id: `${grade}-${day}-4`, subject: 'English', prompt: `Choose the correct sentence.`, options: ['She read every day.', 'She reads every day.', 'She reading every day.', 'She are read every day.'], answer: 1, explanation: 'With “she”, use “reads” to describe a daily habit.'}];
}
export function gradeQuiz(questions: Question[], answers: number[]) {
  if (questions.length !== 5 || answers.length !== 5 || answers.some((v, i) => !Number.isInteger(v) || v < 0 || v >= questions[i].options.length)) throw new Error('Answer all five questions');
  const score = questions.reduce((sum, q, i) => sum + Number(q.answer === answers[i]), 0);
  return {score, passed: score >= 4, explanations: questions.map(q => q.explanation)};
}
