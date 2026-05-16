require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const User = require("../models/User.model");
const Test = require("../models/Test.model");
const Question = require("../models/Question.model");
const Course = require("../models/Course.model");
const Roadmap = require("../models/Roadmap.model");

// ─────────────────────────────────────────────────────────────────
// QUESTIONS BANK
// Add as many as you like — just follow the same structure.
// ─────────────────────────────────────────────────────────────────
const SAT_MATH_QUESTIONS = [
  {
    examType: "SAT", section: "Math", type: "mcq", difficulty: "easy", points: 1,
    questionText: "If 3x + 6 = 21, what is the value of x?",
    options: [
      { id: "A", text: "3" }, { id: "B", text: "5" },
      { id: "C", text: "7" }, { id: "D", text: "9" },
    ],
    correctAnswer: "B",
    explanation: "3x + 6 = 21 → 3x = 15 → x = 5.",
    tags: ["algebra", "linear-equations"],
  },
  {
    examType: "SAT", section: "Math", type: "mcq", difficulty: "medium", points: 1,
    questionText: "A rectangle has a perimeter of 40 cm. If the length is 12 cm, what is the width?",
    options: [
      { id: "A", text: "6 cm" }, { id: "B", text: "8 cm" },
      { id: "C", text: "10 cm" }, { id: "D", text: "14 cm" },
    ],
    correctAnswer: "B",
    explanation: "Perimeter = 2(l + w) → 40 = 2(12 + w) → 20 = 12 + w → w = 8.",
    tags: ["geometry", "perimeter"],
  },
  {
    examType: "SAT", section: "Math", type: "mcq", difficulty: "medium", points: 1,
    questionText: "Which of the following is equivalent to (x² − 9)/(x − 3) for x ≠ 3?",
    options: [
      { id: "A", text: "x − 3" }, { id: "B", text: "x + 3" },
      { id: "C", text: "x² + 3" }, { id: "D", text: "x − 9" },
    ],
    correctAnswer: "B",
    explanation: "x² − 9 = (x+3)(x−3). Dividing by (x−3) gives x+3.",
    tags: ["algebra", "factoring"],
  },
  {
    examType: "SAT", section: "Math", type: "mcq", difficulty: "hard", points: 1,
    questionText: "If f(x) = 2x² − 3x + 1, what is f(−2)?",
    options: [
      { id: "A", text: "3" }, { id: "B", text: "11" },
      { id: "C", text: "15" }, { id: "D", text: "−1" },
    ],
    correctAnswer: "C",
    explanation: "f(−2) = 2(4) − 3(−2) + 1 = 8 + 6 + 1 = 15.",
    tags: ["functions", "quadratics"],
  },
  {
    examType: "SAT", section: "Math", type: "mcq", difficulty: "hard", points: 1,
    questionText: "The mean of 5 numbers is 14. If four of the numbers are 10, 12, 16, and 18, what is the fifth number?",
    options: [
      { id: "A", text: "12" }, { id: "B", text: "14" },
      { id: "C", text: "16" }, { id: "D", text: "10" },
    ],
    correctAnswer: "B",
    explanation: "Sum = 14 × 5 = 70. Sum of 4 known = 56. Fifth = 70 − 56 = 14.",
    tags: ["statistics", "mean"],
  },
];

const SAT_READING_QUESTIONS = [
  {
    examType: "SAT", section: "Reading", type: "mcq", difficulty: "medium", points: 1,
    passage: {
      text: `The ocean covers more than 70 percent of Earth's surface and contains about 97 percent
of Earth's water. Despite its vast size, much of the ocean remains unexplored. Scientists
estimate that more than 80 percent of the ocean is unmapped, unobserved, and unexplored.
This makes the ocean one of the greatest frontiers for scientific discovery on our planet.`,
    },
    questionText: "According to the passage, what percentage of Earth's water is contained in the ocean?",
    options: [
      { id: "A", text: "70 percent" }, { id: "B", text: "80 percent" },
      { id: "C", text: "97 percent" }, { id: "D", text: "100 percent" },
    ],
    correctAnswer: "C",
    explanation: "The passage states the ocean contains 'about 97 percent of Earth's water.'",
    tags: ["reading-comprehension", "science"],
  },
  {
    examType: "SAT", section: "Reading", type: "mcq", difficulty: "medium", points: 1,
    passage: {
      text: `The ocean covers more than 70 percent of Earth's surface and contains about 97 percent
of Earth's water. Despite its vast size, much of the ocean remains unexplored. Scientists
estimate that more than 80 percent of the ocean is unmapped, unobserved, and unexplored.
This makes the ocean one of the greatest frontiers for scientific discovery on our planet.`,
    },
    questionText: "The author's main purpose in this passage is to:",
    options: [
      { id: "A", text: "argue that ocean exploration funding should be increased" },
      { id: "B", text: "describe the ocean's size and highlight how little of it is explored" },
      { id: "C", text: "explain the scientific methods used to map the ocean floor" },
      { id: "D", text: "compare Earth's oceans to those on other planets" },
    ],
    correctAnswer: "B",
    explanation: "The passage describes the ocean's scale (70%, 97%) and emphasises that 80% is unexplored.",
    tags: ["reading-comprehension", "main-idea"],
  },
];

const IELTS_READING_QUESTIONS = [
  {
    examType: "IELTS", section: "Reading", type: "true_false", difficulty: "medium", points: 1,
    passage: {
      text: `Solar energy is one of the fastest-growing renewable energy sources in the world.
Photovoltaic (PV) panels convert sunlight directly into electricity through the photovoltaic effect.
In 2023, solar power provided approximately 5% of global electricity generation, a figure that
has doubled over the last five years. Countries like China, the United States, and Germany
are leading the expansion of solar infrastructure.`,
    },
    questionText: "Solar power's share of global electricity generation has doubled in the past five years.",
    options: [
      { id: "TRUE", text: "TRUE" },
      { id: "FALSE", text: "FALSE" },
      { id: "NOT GIVEN", text: "NOT GIVEN" },
    ],
    correctAnswer: "TRUE",
    explanation: "The passage states the figure 'has doubled over the last five years.'",
    tags: ["ielts-reading", "true-false-not-given"],
  },
  {
    examType: "IELTS", section: "Reading", type: "true_false", difficulty: "medium", points: 1,
    passage: {
      text: `Solar energy is one of the fastest-growing renewable energy sources in the world.
Photovoltaic (PV) panels convert sunlight directly into electricity through the photovoltaic effect.
In 2023, solar power provided approximately 5% of global electricity generation, a figure that
has doubled over the last five years. Countries like China, the United States, and Germany
are leading the expansion of solar infrastructure.`,
    },
    questionText: "PV panels work by storing solar energy in batteries for later use.",
    options: [
      { id: "TRUE", text: "TRUE" },
      { id: "FALSE", text: "FALSE" },
      { id: "NOT GIVEN", text: "NOT GIVEN" },
    ],
    correctAnswer: "FALSE",
    explanation: "PV panels convert sunlight to electricity directly — no mention of battery storage.",
    tags: ["ielts-reading", "true-false-not-given"],
  },
  {
    examType: "IELTS", section: "Reading", type: "mcq", difficulty: "hard", points: 1,
    questionText: "Which word is closest in meaning to 'ubiquitous' as used in academic texts?",
    options: [
      { id: "A", text: "Rare" }, { id: "B", text: "Everywhere" },
      { id: "C", text: "Temporary" }, { id: "D", text: "Expensive" },
    ],
    correctAnswer: "B",
    explanation: "'Ubiquitous' means present, appearing, or found everywhere.",
    tags: ["ielts-vocabulary", "academic-wordlist"],
  },
  {
    examType: "IELTS", section: "Listening", type: "fill_blank", difficulty: "medium", points: 1,
    passage: { audioUrl: "" },
    questionText: "The lecture states that the Great Barrier Reef covers an area of approximately ______ square kilometres.",
    options: [],
    correctAnswer: ["344400", "344,400"],
    explanation: "The Great Barrier Reef covers approximately 344,400 km².",
    tags: ["ielts-listening", "fill-in-blank"],
  },
];

// ─────────────────────────────────────────────────────────────────
// COURSES SEED DATA
// ─────────────────────────────────────────────────────────────────
const COURSES_DATA = [
  {
    title: "SAT Math Complete Prep",
    slug: "sat-math-complete-prep",
    shortDescription: "Master every SAT Math topic from algebra to advanced data analysis.",
    examType: "SAT",
    category: "Math",
    level: "Beginner",
    isPremium: false,
    price: 0,
    durationWeeks: 8,
    learningOutcomes: [
      "Solve all SAT Math question types with confidence",
      "Master linear equations, functions, and data analysis",
      "Apply time-management strategies for the Math section",
    ],
    isPublished: true,
    isFeatured: true,
    modules: [
      {
        title: "Heart of Algebra",
        order: 1,
        lessons: [
          { title: "Linear Equations & Inequalities", type: "video", durationMinutes: 18, isFree: true, order: 1, videoUrl: "" },
          { title: "Systems of Equations", type: "video", durationMinutes: 22, isFree: true, order: 2, videoUrl: "" },
          { title: "Practice: Algebra Drill #1", type: "quiz", durationMinutes: 15, isFree: false, order: 3 },
        ],
      },
      {
        title: "Problem Solving & Data Analysis",
        order: 2,
        lessons: [
          { title: "Ratios, Rates & Percentages", type: "video", durationMinutes: 20, isFree: false, order: 1, videoUrl: "" },
          { title: "Statistics & Probability", type: "video", durationMinutes: 25, isFree: false, order: 2, videoUrl: "" },
        ],
      },
      {
        title: "Passport to Advanced Math",
        order: 3,
        lessons: [
          { title: "Quadratic Equations", type: "video", durationMinutes: 28, isFree: false, order: 1, videoUrl: "" },
          { title: "Polynomials & Rational Expressions", type: "video", durationMinutes: 24, isFree: false, order: 2, videoUrl: "" },
          { title: "Practice: Advanced Math Drill", type: "quiz", durationMinutes: 20, isFree: false, order: 3 },
        ],
      },
    ],
  },
  {
    title: "IELTS Academic Mastery",
    slug: "ielts-academic-mastery",
    shortDescription: "Target band 7.0+ with structured training across all 4 skills.",
    examType: "IELTS",
    category: "Academic",
    level: "Intermediate",
    isPremium: true,
    price: 980000,
    durationWeeks: 8,
    learningOutcomes: [
      "Achieve band 7.0+ in all four sections",
      "Master IELTS Reading True/False/Not Given strategies",
      "Write band-7 Task 1 and Task 2 essays consistently",
    ],
    isPublished: true,
    isFeatured: true,
    modules: [
      {
        title: "IELTS Reading Strategies",
        order: 1,
        lessons: [
          { title: "Overview & Question Types", type: "video", durationMinutes: 15, isFree: true, order: 1, videoUrl: "" },
          { title: "True / False / Not Given Mastery", type: "video", durationMinutes: 20, isFree: false, order: 2, videoUrl: "" },
          { title: "Matching Headings & Features", type: "video", durationMinutes: 22, isFree: false, order: 3, videoUrl: "" },
          { title: "Reading Practice Test #1", type: "practice", durationMinutes: 60, isFree: false, order: 4 },
        ],
      },
      {
        title: "IELTS Writing — Task 1",
        order: 2,
        lessons: [
          { title: "Describing Graphs & Charts", type: "video", durationMinutes: 25, isFree: false, order: 1, videoUrl: "" },
          { title: "Band 7 Sample Answers", type: "article", durationMinutes: 15, isFree: false, order: 2 },
        ],
      },
      {
        title: "IELTS Writing — Task 2",
        order: 3,
        lessons: [
          { title: "Essay Structure & Planning", type: "video", durationMinutes: 20, isFree: false, order: 1, videoUrl: "" },
          { title: "Opinion & Discussion Essays", type: "video", durationMinutes: 28, isFree: false, order: 2, videoUrl: "" },
          { title: "Practice Essay Submission", type: "practice", durationMinutes: 40, isFree: false, order: 3 },
        ],
      },
      {
        title: "Listening & Speaking",
        order: 4,
        lessons: [
          { title: "Listening Section Walkthrough", type: "video", durationMinutes: 20, isFree: false, order: 1, videoUrl: "" },
          { title: "Speaking Part 2 — Long Turn", type: "video", durationMinutes: 18, isFree: false, order: 2, videoUrl: "" },
        ],
      },
    ],
  },
  {
    title: "University Application Pro",
    slug: "university-application-pro",
    shortDescription: "Write a winning personal statement and navigate the full application process.",
    examType: "General",
    category: "Application",
    level: "All Levels",
    isPremium: true,
    price: 1500000,
    durationWeeks: 6,
    learningOutcomes: [
      "Write a compelling personal statement from scratch",
      "Secure strong letters of recommendation",
      "Build a balanced college list and meet every deadline",
    ],
    isPublished: true,
    modules: [
      {
        title: "Understanding University Admissions",
        order: 1,
        lessons: [
          { title: "How Admissions Offices Think", type: "video", durationMinutes: 20, isFree: true, order: 1, videoUrl: "" },
          { title: "Building Your College List", type: "video", durationMinutes: 18, isFree: false, order: 2, videoUrl: "" },
        ],
      },
      {
        title: "Personal Statement",
        order: 2,
        lessons: [
          { title: "Brainstorming Your Story", type: "video", durationMinutes: 22, isFree: false, order: 1, videoUrl: "" },
          { title: "Draft #1 — Structure & Hook", type: "practice", durationMinutes: 60, isFree: false, order: 2 },
          { title: "Common App Essay Examples", type: "article", durationMinutes: 20, isFree: false, order: 3 },
        ],
      },
      {
        title: "Supplemental Essays & Deadlines",
        order: 3,
        lessons: [
          { title: '"Why This School?" Essays', type: "video", durationMinutes: 16, isFree: false, order: 1, videoUrl: "" },
          { title: "Deadline Tracker & Checklist", type: "article", durationMinutes: 10, isFree: false, order: 2 },
        ],
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// SEED FUNCTION
// ─────────────────────────────────────────────────────────────────
const seed = async () => {
  await connectDB();
  console.log("🌱 Starting seed…");

  // Wipe existing data (dev only)
  await Promise.all([
    User.deleteMany({}),
    Test.deleteMany({}),
    Question.deleteMany({}),
    Course.deleteMany({}),
    Roadmap.deleteMany({}),
  ]);
  console.log("🗑️  Cleared existing data.");

  // ── Admin user ─────────────────────────────────────────────────
  const admin = await User.create({
    name: "FenixRise Admin",
    email: "admin@fenixrise.uz",
    password: "Admin@1234",
    role: "admin",
    plan: "phoenix",
    isEmailVerified: true,
  });
  console.log(`✅ Admin created: admin@fenixrise.uz / Admin@1234`);

  // ── Demo student ───────────────────────────────────────────────
  const student = await User.create({
    name: "Demo Student",
    email: "student@fenixrise.uz",
    password: "Student@1234",
    role: "student",
    plan: "rise",
    isEmailVerified: true,
    scores: { sat: 1180, ielts: 6.0 },
    profile: { city: "Tashkent", targetUniversities: ["University of Edinburgh", "TU Munich"] },
  });
  console.log(`✅ Demo student: student@fenixrise.uz / Student@1234`);

  // ── Insert Questions ───────────────────────────────────────────
  const allQuestions = [
    ...SAT_MATH_QUESTIONS,
    ...SAT_READING_QUESTIONS,
    ...IELTS_READING_QUESTIONS,
  ].map((q) => ({ ...q, createdBy: admin._id }));

  const insertedQuestions = await Question.insertMany(allQuestions);
  console.log(`✅ ${insertedQuestions.length} questions inserted.`);

  // Partition inserted questions by type for test assembly
  const satMathQs    = insertedQuestions.filter((q) => q.examType === "SAT" && q.section === "Math");
  const satReadingQs = insertedQuestions.filter((q) => q.examType === "SAT" && q.section === "Reading");
  const ieltsQs      = insertedQuestions.filter((q) => q.examType === "IELTS");

  // ── Tests ──────────────────────────────────────────────────────
  const tests = await Test.insertMany([
    {
      title: "SAT Math Practice Test #1",
      slug: "sat-math-practice-1",
      description: "A focused SAT Math section covering Heart of Algebra and Advanced Math.",
      examType: "SAT",
      category: "Math",
      difficulty: "Mixed",
      isPremium: false,
      isPublished: true,
      isFeatured: true,
      order: 1,
      maxScore: satMathQs.length,
      tags: ["sat", "math", "algebra"],
      sections: [
        {
          title: "Math — No Calculator",
          instructions: "For each question, choose the best answer from the options provided.",
          timeLimit: 25,
          questions: satMathQs.map((q) => q._id),
        },
      ],
      createdBy: admin._id,
    },
    {
      title: "SAT Reading Practice Test #1",
      slug: "sat-reading-practice-1",
      description: "Practice SAT Reading passages covering science and humanities.",
      examType: "SAT",
      category: "Reading",
      difficulty: "Mixed",
      isPremium: false,
      isPublished: true,
      isFeatured: false,
      order: 2,
      maxScore: satReadingQs.length,
      tags: ["sat", "reading", "comprehension"],
      sections: [
        {
          title: "Reading Comprehension",
          instructions: "Read each passage carefully, then answer the questions that follow.",
          timeLimit: 20,
          questions: satReadingQs.map((q) => q._id),
        },
      ],
      createdBy: admin._id,
    },
    {
      title: "IELTS Academic Reading — Practice #1",
      slug: "ielts-reading-practice-1",
      description: "Mixed IELTS Academic Reading questions including True/False/Not Given.",
      examType: "IELTS",
      category: "Reading",
      difficulty: "Intermediate",
      isPremium: true,
      isPublished: true,
      isFeatured: true,
      order: 3,
      maxScore: ieltsQs.length,
      tags: ["ielts", "reading", "true-false"],
      sections: [
        {
          title: "Section 1 — Short Answer & True/False",
          instructions: "Answer TRUE, FALSE, or NOT GIVEN based on the information in the passage.",
          timeLimit: 20,
          questions: ieltsQs.map((q) => q._id),
        },
      ],
      createdBy: admin._id,
    },
  ]);
  console.log(`✅ ${tests.length} tests inserted.`);

  // ── Courses ────────────────────────────────────────────────────
  const courseDocs = COURSES_DATA.map((c) => ({ ...c, instructor: admin._id }));
  const courses = await Course.insertMany(courseDocs);
  console.log(`✅ ${courses.length} courses inserted.`);

  // ── Demo roadmap ───────────────────────────────────────────────
  const startDate = new Date();
  await Roadmap.create({
    user: student._id,
    targetExam: "SAT",
    targetScore: 1400,
    currentScore: 1180,
    targetUniversities: ["University of Edinburgh", "TU Munich"],
    applicationDeadline: new Date(startDate.getFullYear() + 1, 0, 1),
    totalWeeks: 12,
    startDate,
    generatedBy: "ai",
    milestones: [
      { week: 1, title: "Baseline Diagnostic Test", type: "practice_test", isCompleted: true, completedAt: new Date(), order: 1, description: "Complete a full diagnostic to identify your strengths and gaps." },
      { week: 2, title: "Heart of Algebra — Module 1", type: "study", isCompleted: true, completedAt: new Date(), order: 2, description: "Work through all linear equation and inequality lessons." },
      { week: 3, title: "SAT Math Drill #1", type: "practice_test", isCompleted: false, order: 3, description: "Take the SAT Math Practice Test #1 on FenixRise." },
      { week: 4, title: "Problem Solving & Data Analysis", type: "study", isCompleted: false, order: 4, description: "Complete ratios, percentages, and statistics lessons." },
      { week: 5, title: "SAT Reading — Passage Strategies", type: "study", isCompleted: false, order: 5, description: "Learn skimming and evidence-finding techniques." },
      { week: 6, title: "Mid-Point Full Practice Test", type: "practice_test", isCompleted: false, order: 6, description: "Full timed SAT practice test — aim for +80 point improvement." },
      { week: 7, title: "Review Weak Areas", type: "review", isCompleted: false, order: 7, description: "Focus on your lowest-scoring question types from Week 6." },
      { week: 8, title: "Advanced Math — Quadratics", type: "study", isCompleted: false, order: 8, description: "Master quadratic equations and polynomial expressions." },
      { week: 9, title: "Essay Outlining Practice", type: "study", isCompleted: false, order: 9, description: "Write and time three SAT essay practice responses." },
      { week: 10, title: "Second Full Practice Test", type: "practice_test", isCompleted: false, order: 10, description: "Simulate test-day conditions. Track your score improvement." },
      { week: 11, title: "Final Review & Weak Spots", type: "review", isCompleted: false, order: 11, description: "Revisit every section where you scored below 70%." },
      { week: 12, title: "Test Day Preparation", type: "milestone", isCompleted: false, order: 12, description: "Rest, review logistics, and prepare your test-day kit." },
    ],
    totalMilestones: 12,
    completedMilestones: 2,
    progressPercent: 17,
  });
  console.log(`✅ Demo roadmap created for student.`);

  console.log("\n🔥 Seed complete! Run the server and go.\n");
  process.exit(0);
};

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
