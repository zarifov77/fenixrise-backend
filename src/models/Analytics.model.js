const mongoose = require("mongoose");

const analyticsSchema = new mongoose.Schema({
  // Who
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  userEmail: { type: String },
  userPlan:  { type: String, enum: ["free","rise","phoenix"], default: "free" },

  // What
  event: {
    type: String,
    enum: [
      "login", "logout", "register",
      "test_started", "test_finished", "question_answered",
      "whiteboard_created", "whiteboard_opened",
      "note_created", "note_edited",
      "roadmap_created", "roadmap_day_completed",
      "course_enrolled", "course_lesson_watched",
      "advisor_message_sent",
      "university_favourited",
      "profile_updated",
      "study_time",
      "page_view",
    ],
    required: true,
    index: true,
  },

  // Context
  metadata: {
    // test events
    testId:       String,
    testTitle:    String,
    examType:     String,
    score:        Number,
    timeTaken:    Number,   // seconds
    questionsTotal: Number,
    questionsCorrect: Number,

    // page/navigation
    page:         String,
    referrer:     String,

    // study time
    duration:     Number,   // seconds

    // general
    extra:        mongoose.Schema.Types.Mixed,
  },

  // When & Where
  createdAt:  { type: Date, default: Date.now, index: true },
  date:       { type: String, index: true },  // "2025-05-13" for daily aggregation
  hour:       { type: Number },               // 0-23 for hourly aggregation
  dayOfWeek:  { type: Number },              // 0-6

  // Device
  ip:         String,
  userAgent:  String,
  country:    String,
}, {
  versionKey: false,
});

// Compound indexes for fast queries
analyticsSchema.index({ event: 1, createdAt: -1 });
analyticsSchema.index({ userId: 1, event: 1, createdAt: -1 });
analyticsSchema.index({ date: 1, event: 1 });
analyticsSchema.index({ userPlan: 1, event: 1 });

module.exports = mongoose.model("Analytics", analyticsSchema);
