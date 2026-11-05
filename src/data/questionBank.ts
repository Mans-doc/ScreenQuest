export interface QuizQuestionItem {
  id: string;
  grade: number; // 2, 3, 4
  dayNumber: number; // 1..7
  questionIndex: number; // 1..5
  subject: "MATH" | "ENGLISH";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const grade2Templates: Array<
  Omit<QuizQuestionItem, "id" | "grade" | "dayNumber" | "questionIndex">
> = [
  // Day 1
  {
    subject: "MATH",
    prompt: "Aidar has 14 apples and buys 9 more at the Green Bazaar. How many apples does he have now?",
    options: ["21", "23", "24", "25"],
    correctIndex: 1,
    explanation: "14 + 9 = 23! You can add 14 + 6 = 20, then add the remaining 3 to get 23.",
  },
  {
    subject: "MATH",
    prompt: "What is 32 minus 15?",
    options: ["15", "17", "18", "19"],
    correctIndex: 1,
    explanation: "32 - 10 is 22, and 22 - 5 is 17!",
  },
  {
    subject: "MATH",
    prompt: "Which number comes next in the skip-counting pattern: 5, 10, 15, 20, ___?",
    options: ["22", "24", "25", "30"],
    correctIndex: 2,
    explanation: "When counting by 5s, 20 + 5 = 25.",
  },
  {
    subject: "ENGLISH",
    prompt: "Choose the correct plural word for 'one child, three ___':",
    options: ["childs", "children", "childes", "childrens"],
    correctIndex: 1,
    explanation: "'Children' is the special plural form of 'child' in English.",
  },
  {
    subject: "ENGLISH",
    prompt: "Which word is the OPPOSITE (antonym) of 'Brave'?",
    options: ["Strong", "Afraid", "Happy", "Fast"],
    correctIndex: 1,
    explanation: "'Brave' means not scared, so its opposite is 'Afraid'.",
  },
  // Day 2
  {
    subject: "MATH",
    prompt: "There are 4 plates on the table with 5 baursaks on each plate. How many baursaks are there in total?",
    options: ["9", "15", "20", "25"],
    correctIndex: 2,
    explanation: "4 groups of 5 is 5 + 5 + 5 + 5 = 20 baursaks!",
  },
  {
    subject: "MATH",
    prompt: "How many minutes are in half an hour?",
    options: ["15 minutes", "30 minutes", "45 minutes", "60 minutes"],
    correctIndex: 1,
    explanation: "A full hour has 60 minutes, so half of 60 is 30 minutes.",
  },
  {
    subject: "MATH",
    prompt: "What is the value of the digit 7 in the number 74?",
    options: ["7", "17", "70", "700"],
    correctIndex: 2,
    explanation: "In 74, the 7 is in the tens place, which means 7 tens = 70.",
  },
  {
    subject: "ENGLISH",
    prompt: "Fill in the blank: 'Yesterday, my family ___ to Kok-Tobe park.'",
    options: ["go", "goes", "went", "going"],
    correctIndex: 2,
    explanation: "Because it happened 'yesterday' (in the past), we use the past tense 'went'.",
  },
  {
    subject: "ENGLISH",
    prompt: "Which word describes something that shines brightly in the sky during the day?",
    options: ["Moon", "Sun", "Cloud", "Shadow"],
    correctIndex: 1,
    explanation: "The Sun shines brightly in the daytime sky!",
  },
];

const grade3Templates: Array<
  Omit<QuizQuestionItem, "id" | "grade" | "dayNumber" | "questionIndex">
> = [
  // Day 1
  {
    subject: "MATH",
    prompt: "What is 7 × 8?",
    options: ["48", "54", "56", "64"],
    correctIndex: 2,
    explanation: "5, 6, 7, 8 -> 56 = 7 × 8! Seven groups of eight equal 56.",
  },
  {
    subject: "MATH",
    prompt: "A book has 45 pages. If you read 9 pages every day, how many days will it take to finish?",
    options: ["4 days", "5 days", "6 days", "7 days"],
    correctIndex: 1,
    explanation: "45 ÷ 9 = 5 days because 9 × 5 = 45.",
  },
  {
    subject: "MATH",
    prompt: "A square garden has sides that are 6 meters long. What is the perimeter of the garden?",
    options: ["12 meters", "18 meters", "24 meters", "36 meters"],
    correctIndex: 2,
    explanation: "Perimeter is the distance around all 4 sides: 6 + 6 + 6 + 6 = 24 meters.",
  },
  {
    subject: "ENGLISH",
    prompt: "What does the word 'Curious' mean in: 'The curious kitten explored the garden'?",
    options: ["Sleepy and tired", "Eager to learn or know something", "Very angry", "Moving very slowly"],
    correctIndex: 1,
    explanation: "'Curious' means wanting to explore, discover, and learn new things!",
  },
  {
    subject: "ENGLISH",
    prompt: "Choose the sentence with the correct grammar:",
    options: [
      "She don't like cold milk.",
      "She doesn't likes cold milk.",
      "She doesn't like cold milk.",
      "She not like cold milk.",
    ],
    correctIndex: 2,
    explanation: "With 'She/He/It', we use 'doesn't' + base verb ('like').",
  },
  // Day 2
  {
    subject: "MATH",
    prompt: "What is 350 + 275?",
    options: ["525", "615", "625", "635"],
    correctIndex: 2,
    explanation: "350 + 200 = 550, and 550 + 75 = 625!",
  },
  {
    subject: "MATH",
    prompt: "If a pizza is cut into 8 equal slices and you eat 3 slices, what fraction of the pizza is LEFT?",
    options: ["3/8", "5/8", "4/8", "6/8"],
    correctIndex: 1,
    explanation: "8 slices minus 3 eaten slices leaves 5 out of 8 slices (5/8).",
  },
  {
    subject: "MATH",
    prompt: "What is 9 × 6?",
    options: ["45", "52", "54", "63"],
    correctIndex: 2,
    explanation: "9 × 6 = 54 (10 × 6 is 60, minus 6 is 54).",
  },
  {
    subject: "ENGLISH",
    prompt: "Which word is a SYNONYM (same meaning) for 'Enormous'?",
    options: ["Tiny", "Huge", "Quiet", "Polite"],
    correctIndex: 1,
    explanation: "Both 'Enormous' and 'Huge' mean very, very big!",
  },
  {
    subject: "ENGLISH",
    prompt: "Complete the sentence: 'Almaty is ___ than Astana in winter.'",
    options: ["warm", "warmer", "warmest", "more warm"],
    correctIndex: 1,
    explanation: "When comparing two cities with 'than', we add '-er' -> 'warmer'.",
  },
];

const grade4Templates: Array<
  Omit<QuizQuestionItem, "id" | "grade" | "dayNumber" | "questionIndex">
> = [
  // Day 1
  {
    subject: "MATH",
    prompt: "What is 12 × 11?",
    options: ["121", "122", "132", "144"],
    correctIndex: 2,
    explanation: "12 × 10 = 120, plus one more 12 gives 132!",
  },
  {
    subject: "MATH",
    prompt: "A train leaves Almaty at 14:15 and arrives at 16:00. How many minutes did the trip take?",
    options: ["95 minutes", "105 minutes", "115 minutes", "125 minutes"],
    correctIndex: 1,
    explanation: "From 14:15 to 15:15 is 60 minutes, plus 45 minutes to 16:00 = 105 minutes.",
  },
  {
    subject: "MATH",
    prompt: "A rectangle has a length of 9 cm and a width of 4 cm. What is its AREA?",
    options: ["13 sq cm", "26 sq cm", "32 sq cm", "36 sq cm"],
    correctIndex: 3,
    explanation: "Area of a rectangle = length × width = 9 × 4 = 36 square cm.",
  },
  {
    subject: "ENGLISH",
    prompt: "What does 'Persevere' mean in: 'Even when the puzzle was hard, Dana chose to persevere'?",
    options: [
      "Give up quickly",
      "Keep trying despite difficulty",
      "Ask someone else to do it",
      "Hide the puzzle in a box",
    ],
    correctIndex: 1,
    explanation: "To 'persevere' means to keep working hard and not give up even when something is challenging.",
  },
  {
    subject: "ENGLISH",
    prompt: "Choose the correct sentence using the Present Perfect tense:",
    options: [
      "I have finished my homework already.",
      "I has finished my homework already.",
      "I have finish my homework already.",
      "I finished have my homework already.",
    ],
    correctIndex: 0,
    explanation: "With 'I', we use 'have' + past participle ('finished').",
  },
  // Day 2
  {
    subject: "MATH",
    prompt: "What is 144 ÷ 12?",
    options: ["10", "11", "12", "14"],
    correctIndex: 2,
    explanation: "Since 12 × 12 = 144, 144 ÷ 12 = 12!",
  },
  {
    subject: "MATH",
    prompt: "Which decimal is equal to the fraction 3/4?",
    options: ["0.25", "0.34", "0.50", "0.75"],
    correctIndex: 3,
    explanation: "1/4 is 0.25, so 3 quarters (3/4) is 3 × 0.25 = 0.75.",
  },
  {
    subject: "MATH",
    prompt: "If 3 notebooks cost 900 KZT, how much do 5 notebooks cost?",
    options: ["1,200 KZT", "1,500 KZT", "1,800 KZT", "2,100 KZT"],
    correctIndex: 1,
    explanation: "One notebook costs 900 ÷ 3 = 300 KZT. So 5 notebooks cost 5 × 300 = 1,500 KZT.",
  },
  {
    subject: "ENGLISH",
    prompt: "In the sentence 'The mountain peak was visible from our window', what does 'visible' mean?",
    options: ["Covered in snow", "Able to be seen", "Very far away", "Impossible to climb"],
    correctIndex: 1,
    explanation: "'Visible' comes from vision/see — it means able to be seen.",
  },
  {
    subject: "ENGLISH",
    prompt: "Which connector best completes: 'Aidar wanted to play tablet games, ___ he finished his reading quest first.'",
    options: ["so", "because", "although", "unless"],
    correctIndex: 0,
    explanation: "'so' shows the result or action taken to achieve his goal.",
  },
];

function buildFullBank(): QuizQuestionItem[] {
  const result: QuizQuestionItem[] = [];
  const grades: Array<{ grade: number; templates: typeof grade2Templates }> = [
    { grade: 2, templates: grade2Templates },
    { grade: 3, templates: grade3Templates },
    { grade: 4, templates: grade4Templates },
  ];

  for (const { grade, templates } of grades) {
    for (let day = 1; day <= 7; day++) {
      // Alternate between Set A (indices 0..4) and Set B (indices 5..9) with day-specific variations
      const offset = day % 2 === 1 ? 0 : 5;
      for (let qIdx = 1; qIdx <= 5; qIdx++) {
        const base = templates[offset + (qIdx - 1)];
        result.push({
          id: `g${grade}-d${day}-q${qIdx}`,
          grade,
          dayNumber: day,
          questionIndex: qIdx,
          subject: base.subject,
          prompt: base.prompt,
          options: base.options,
          correctIndex: base.correctIndex,
          explanation: base.explanation,
        });
      }
    }
  }
  return result;
}

export const QUESTION_BANK: QuizQuestionItem[] = buildFullBank();

