const mongoose = require("mongoose");

/**
 * An Attempt is one student's sitting of one Test.
 * Records every answer, time taken, score, and section-level stats.
 */
const attemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Test",
      required: true,
    },

    // ── Status ────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ["in_progress", "completed", "abandoned", "timed_out"],
      default: "in_progress",
    },

    // ── Timing ────────────────────────────────────────────────────
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
    timeTakenSeconds: { type: Number, default: 0 },  // total elapsed

    // ── Answers ───────────────────────────────────────────────────
    // One entry per question attempted
    answers: [
      {
        question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
        sectionIndex: { type: Number, required: true }, // which section
        givenAnswer: { type: mongoose.Schema.Types.Mixed, default: null },
        isCorrect: { type: Boolean, default: null },     // null = not yet evaluated (essays)
        pointsEarned: { type: Number, default: 0 },
        timeSpentSeconds: { type: Number, default: 0 },
        isFlagged: { type: Boolean, default: false },    // student flagged for review
        essayGrade: {                                    // for essay questions
          totalPoints: { type: Number, default: null },
          feedback: { type: String, default: "" },
          gradedBy: { type: String, enum: ["ai", "mentor", null], default: null },
          gradedAt: { type: Date, default: null },
        },
      },
    ],

    // ── Score summary ─────────────────────────────────────────────
    score: {
      raw: { type: Number, default: 0 },         // total points earned
      percentage: { type: Number, default: 0 },  // 0–100
      scaled: { type: Number, default: null },   // e.g. 800 for SAT math
    },

    // ── Section breakdown ─────────────────────────────────────────
    sectionScores: [
      {
        sectionIndex: Number,
        sectionTitle: String,
        correctCount: Number,
        totalCount: Number,
        percentageScore: Number,
      },
    ],

    // ── AI feedback (generated after submission) ──────────────────
    aiFeedback: {
      summary: { type: String, default: "" },
      strengths: [{ type: String }],
      weaknesses: [{ type: String }],
      recommendedTopics: [{ type: String }],
      generatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────
attemptSchema.index({ user: 1, test: 1 });
attemptSchema.index({ user: 1, status: 1 });
attemptSchema.index({ test: 1, status: 1 });
attemptSchema.index({ submittedAt: -1 });

module.exports = mongoose.model("Attempt", attemptSchema);
