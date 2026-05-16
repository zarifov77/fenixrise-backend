const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema({
  title:           { type: String, required: true },
  description:     { type: String, default: "" },
  type:            { type: String, enum: ["video","article","quiz","practice","live"], default: "video" },
  videoUrl:        { type: String, default: "" },
  videoProvider:   { type: String, enum: ["youtube","vimeo","cloudinary","local"], default: "youtube" },
  articleContent:  { type: String, default: "" },
  durationMinutes: { type: Number, default: 0 },
  attachments:     [{ name: String, url: String }],
  isFree:          { type: Boolean, default: false },
  order:           { type: Number, default: 0 },
  isPublished:     { type: Boolean, default: true },
});

const moduleSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, default: "" },
  order:       { type: Number, default: 0 },
  lessons:     [lessonSchema],
});

const courseSchema = new mongoose.Schema(
  {
    title:            { type: String, required: true, trim: true },
    slug:             { type: String, required: true, unique: true, lowercase: true },
    shortDescription: { type: String, default: "", maxlength: 200 },
    description:      { type: String, default: "" },
    coverImage:       { type: String, default: "" },
    promoVideoUrl:    { type: String, default: "" },
    examType: {
      type: String,
      enum: ["SAT","IELTS","TOEFL","GRE","GMAT","ACT","General"],
      required: true,
    },
    category: { type: String, default: "" },
    level: {
      type: String,
      enum: ["Beginner","Intermediate","Advanced","All Levels"],
      default: "All Levels",
    },
    tags:     [{ type: String }],
    language: { type: String, default: "English" },
    modules:  [moduleSchema],
    isPremium:      { type: Boolean, default: true },
    price:          { type: Number, default: 0 },
    discountPrice:  { type: Number, default: null },
    currency:       { type: String, default: "UZS" },
    totalEnrolled:  { type: Number, default: 0 },
    averageRating:  { type: Number, default: 0, min: 0, max: 5 },
    totalRatings:   { type: Number, default: 0 },
    completionRate: { type: Number, default: 0 },
    learningOutcomes: [{ type: String }],
    requirements:     [{ type: String }],
    targetAudience:   [{ type: String }],
    instructor:   { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isPublished:  { type: Boolean, default: false },
    isFeatured:   { type: Boolean, default: false },
    publishedAt:  { type: Date, default: null },
    durationWeeks:{ type: Number, default: 4 },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

courseSchema.index({ examType: 1, isPublished: 1 });
courseSchema.index({ isPremium: 1 });

courseSchema.virtual("totalLessons").get(function () {
  return this.modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
});

courseSchema.virtual("totalDurationMinutes").get(function () {
  return this.modules.reduce(
    (sum, m) => sum + m.lessons.reduce((s, l) => s + (l.durationMinutes || 0), 0), 0
  );
});

module.exports = mongoose.model("Course", courseSchema);
