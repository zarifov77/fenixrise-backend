const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },
    avatar: { type: String, default: "" },
    role: {
      type: String,
      enum: ["student", "mentor", "admin"],
      default: "student",
    },
    profile: {
      phone:               { type: String, default: "" },
      city:                { type: String, default: "" },
      bio:                 { type: String, default: "", maxlength: 300 },
      targetUniversities:  [{ type: String }],
      targetCountries:     [{ type: String }],
      currentGPA:          { type: Number, min: 0, max: 4 },
      graduationYear:      { type: Number },
    },
    scores: {
      sat:   { type: Number, default: null },
      ielts: { type: Number, default: null },
      toefl: { type: Number, default: null },
    },
    plan: {
      type: String,
      enum: ["free", "rise", "phoenix"],
      default: "free",
    },
    planExpiresAt: { type: Date, default: null },
    enrolledCourses: [{
      course:      { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
      enrolledAt:  { type: Date, default: Date.now },
      progress:    { type: Number, default: 0 },
      completedAt: { type: Date, default: null },
    }],
    isEmailVerified:      { type: Boolean, default: false },
    emailVerifyToken:     { type: String, select: false },
    passwordResetToken:   { type: String, select: false },
    passwordResetExpires: { type: Date,   select: false },
    refreshToken:         { type: String, select: false },
    lastLoginAt:          { type: Date },
    isActive:             { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtual ───────────────────────────────────────────────────────
userSchema.virtual("isPremium").get(function () {
  if (this.plan === "free") return false;
  if (!this.planExpiresAt) return true;
  return this.planExpiresAt > new Date();
});

// ── Hash password before save (modern async, no next param) ───────
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// ── Compare password ──────────────────────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Strip sensitive fields ────────────────────────────────────────
userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.emailVerifyToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
