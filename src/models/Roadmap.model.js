const mongoose = require("mongoose");

const milestoneSchema = new mongoose.Schema({
  week:        { type: Number, required: true },
  title:       { type: String, required: true },
  description: { type: String, default: "" },
  type: {
    type: String,
    enum: ["study","practice_test","review","application","deadline","milestone"],
    default: "study",
  },
  dueDate:     { type: Date, default: null },
  isCompleted: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
  resources: [{
    type:  { type: String, enum: ["test","course","lesson","link"] },
    title: String,
    url:   String,
  }],
  order: { type: Number, default: 0 },
});

const roadmapSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    goalDescription:     { type: String, default: "" },
    targetExam:          { type: String, enum: ["SAT","IELTS","TOEFL","Both","Other"], default: "SAT" },
    targetScore:         { type: Number, default: null },
    currentScore:        { type: Number, default: null },
    targetUniversities:  [{ type: String }],
    applicationDeadline: { type: Date, default: null },
    totalWeeks:          { type: Number, default: 12 },
    startDate:           { type: Date, default: Date.now },
    generatedBy:         { type: String, enum: ["ai","mentor","manual"], default: "ai" },
    lastUpdated:         { type: Date, default: Date.now },
    milestones:          [milestoneSchema],
    completedMilestones: { type: Number, default: 0 },
    totalMilestones:     { type: Number, default: 0 },
    progressPercent:     { type: Number, default: 0 },
    aiInsights: {
      strengths:       [{ type: String }],
      gaps:            [{ type: String }],
      recommendations: [{ type: String }],
      updatedAt:       { type: Date },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Roadmap", roadmapSchema);
