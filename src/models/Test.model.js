const mongoose = require("mongoose");

const testSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    slug:        { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: "" },
    coverImage:  { type: String, default: "" },
    examType: {
      type: String,
      required: true,
      enum: ["SAT", "IELTS", "TOEFL", "GRE", "GMAT", "ACT", "General"],
    },
    category:   { type: String, required: true },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "Mixed"],
      default: "Mixed",
    },
    tags: [{ type: String }],
    sections: [
      {
        title:        { type: String, required: true },
        instructions: { type: String, default: "" },
        timeLimit:    { type: Number, default: null },
        questions:    [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
      },
    ],
    totalTimeLimit: { type: Number, default: null },
    passingScore:   { type: Number, default: null },
    maxScore:       { type: Number, default: 100 },
    isPremium:      { type: Boolean, default: false },
    isPublished:    { type: Boolean, default: false },
    isFeatured:     { type: Boolean, default: false },
    order:          { type: Number, default: 0 },
    totalAttempts:  { type: Number, default: 0 },
    averageScore:   { type: Number, default: 0 },
    createdBy:      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// Only define indexes here — NOT in field definition (avoids duplicate warning)
testSchema.index({ examType: 1, isPublished: 1 });
testSchema.index({ isPremium: 1 });

testSchema.virtual("totalQuestions").get(function () {
  return this.sections.reduce((sum, s) => sum + (s.questions?.length || 0), 0);
});

module.exports = mongoose.model("Test", testSchema);
