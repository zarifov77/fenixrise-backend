const User = require("../models/User.model");
const Attempt = require("../models/Attempt.model");
const Roadmap = require("../models/Roadmap.model");
const { ok, fail, paginate } = require("../utils/response.utils");

// ── GET /api/users/profile ────────────────────────────────────────
const getProfile = async (req, res) => {
  return ok(res, req.user.toSafeJSON());
};

// ── PATCH /api/users/profile ──────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const allowed = ["name", "avatar", "profile"];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return ok(res, user.toSafeJSON(), "Profile updated.");
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users/dashboard ──────────────────────────────────────
// Returns a summary of everything needed to render the dashboard
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Last 5 test attempts
    const recentAttempts = await Attempt.find({ user: userId, status: "completed" })
      .sort({ submittedAt: -1 })
      .limit(5)
      .populate("test", "title examType category");

    // All-time stats
    const allAttempts = await Attempt.find({ user: userId, status: "completed" });
    const totalTests = allAttempts.length;
    const avgScore =
      totalTests > 0
        ? Math.round(allAttempts.reduce((s, a) => s + a.score.percentage, 0) / totalTests)
        : 0;

    // Best scores per exam type
    const satAttempts = allAttempts.filter((a) => a.test?.examType === "SAT");
    const ieltsAttempts = allAttempts.filter((a) => a.test?.examType === "IELTS");

    // Score over time (last 10)
    const scoreHistory = allAttempts
      .sort((a, b) => a.submittedAt - b.submittedAt)
      .slice(-10)
      .map((a) => ({
        date: a.submittedAt,
        score: a.score.percentage,
        examType: a.examType || "General",
        testTitle: a.test?.title || "Test",
      }));

    // Roadmap snapshot
    const roadmap = await Roadmap.findOne({ user: userId }).select(
      "progressPercent completedMilestones totalMilestones targetExam targetScore currentScore"
    );

    // Enrolled courses (from user doc)
    const userWithCourses = await User.findById(userId).populate({
      path: "enrolledCourses.course",
      select: "title examType coverImage",
    });

    return ok(res, {
      stats: {
        totalTests,
        avgScore,
        currentSatScore: req.user.scores?.sat || null,
        currentIeltsScore: req.user.scores?.ielts || null,
        streak: 0, // TODO: implement daily streak
      },
      recentAttempts,
      scoreHistory,
      roadmap,
      enrolledCourses: userWithCourses.enrolledCourses.slice(0, 4),
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users/progress ───────────────────────────────────────
const getProgress = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const attempts = await Attempt.find({ user: userId, status: "completed" })
      .sort({ submittedAt: 1 })
      .populate("test", "title examType category");

    // Group by examType
    const grouped = {};
    attempts.forEach((a) => {
      const type = a.test?.examType || "General";
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push({
        date: a.submittedAt,
        percentage: a.score.percentage,
        raw: a.score.raw,
        scaled: a.score.scaled,
        testTitle: a.test?.title,
        timeTaken: a.timeTakenSeconds,
      });
    });

    return ok(res, { grouped, total: attempts.length });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/users/scores ───────────────────────────────────────
const updateScores = async (req, res, next) => {
  try {
    const { sat, ielts, toefl } = req.body;
    const scores = {};
    if (sat !== undefined) scores["scores.sat"] = sat;
    if (ielts !== undefined) scores["scores.ielts"] = ielts;
    if (toefl !== undefined) scores["scores.toefl"] = toefl;

    const user = await User.findByIdAndUpdate(req.user._id, scores, { new: true });
    return ok(res, user.toSafeJSON(), "Scores updated.");
  } catch (err) {
    next(err);
  }
};

// ── Admin: GET /api/users (list all) ─────────────────────────────
const listUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.plan) filter.plan = req.query.plan;
    if (req.query.role) filter.role = req.query.role;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return paginate(res, users, total, page, limit);
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, getDashboard, getProgress, updateScores, listUsers };
