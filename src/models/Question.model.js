const mongoose = require("mongoose");

/**
 * A Question belongs to one or more tests via Test.sections.questions refs.
 * Supports all question types used in SAT, IELTS, TOEFL.
 */
const questionSchema = new mongoose.Schema(
  {
    // ── Classification ────────────────────────────────────────────
    examType: {
      type: String,
      enum: ["SAT Math", "SAT EBRW", "IELTS", "TOEFL", "GRE", "GMAT", "ACT", "General"],
      required: true,
    },
    topic: {
      type: String,
      required: true,
    },
    subtopic: {
      type: String,
    },
    section: {
      // e.g. "Math", "Reading", "Writing", "Listening", "Speaking"
      type: String,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "mcq",           // Single correct answer
        "multi_select",  // Multiple correct answers
        "fill_blank",    // Text input
        "true_false",    // True / False / Not Given (IELTS)
        "matching",      // Match column A to column B
        "ordering",      // Drag to reorder
        "essay",         // Long-form written answer
        "short_answer",  // Short written answer
      ],
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    points: { type: Number, default: 1 },

    // ── Passage (for reading comprehension groups) ────────────────
    passage: {
      text: { type: String, default: "" },  // Reading passage
      audioUrl: { type: String, default: "" }, // Listening audio
      imageUrl: { type: String, default: "" }, // Image/chart
      source: { type: String, default: "" },   // Citation
    },

    // ── Question body ─────────────────────────────────────────────
    questionText: { type: String, required: true },
    questionImageUrl: { type: String, default: "" },

    // ── Answer options (MCQ / multi_select / true_false / matching) ──
    options: [
      {
        id: { type: String, required: true }, // "A", "B", "C", "D"
        text: { type: String, required: true },
        imageUrl: { type: String, default: "" },
      },
    ],

    // ── Correct answer(s) ─────────────────────────────────────────
    // For mcq/true_false:      single string  e.g. "A"
    // For multi_select:        array           e.g. ["A","C"]
    // For fill_blank/short:    string or array of accepted answers
    // For essay:               rubric object (see below)
    correctAnswer: { type: mongoose.Schema.Types.Mixed, required: true },

    // ── Explanation ───────────────────────────────────────────────
    explanation: { type: String, default: "" },
    explanationVideoUrl: { type: String, default: "" },

    // ── Essay rubric (only for type:"essay") ──────────────────────
    rubric: {
      criteria: [
        {
          name: String,        // e.g. "Task Achievement"
          maxPoints: Number,
          description: String,
        },
      ],
    },

    // ── Metadata ──────────────────────────────────────────────────
    tags: [{ type: String }],   // e.g. ["algebra", "linear-equations"]
    source: { type: String, default: "" },    // e.g. "Official SAT 2024 #3"
    isActive: { type: Boolean, default: true },

    // ── Stats (denormalised) ──────────────────────────────────────
    timesAnswered: { type: Number, default: 0 },
    timesCorrect: { type: Number, default: 0 },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────
questionSchema.index({ examType: 1, section: 1 });
questionSchema.index({ difficulty: 1 });
questionSchema.index({ tags: 1 });

// ── Virtual: accuracy rate ────────────────────────────────────────
questionSchema.virtual("accuracyRate").get(function () {
  if (!this.timesAnswered) return null;
  return Math.round((this.timesCorrect / this.timesAnswered) * 100);
});

module.exports = mongoose.model("Question", questionSchema);
