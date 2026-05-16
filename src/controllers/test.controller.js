const Test = require("../models/Test.model");
const Question = require("../models/Question.model");
const { ok, created, fail, paginate } = require("../utils/response.utils");

// ── GET /api/tests ────────────────────────────────────────────────
const listTests = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip  = (page - 1) * limit;

    const filter = { isPublished: true };
    if (req.query.examType)   filter.examType   = req.query.examType;
    if (req.query.category)   filter.category   = req.query.category;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    if (req.query.featured === "true") filter.isFeatured = true;

    // Free users: only see free tests unless premium
    const userIsPremium = req.user?.isPremium || req.user?.role === "admin";
    if (!userIsPremium) filter.isPremium = false;

    const [tests, total] = await Promise.all([
      Test.find(filter)
        .sort({ order: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-sections.questions"), // don't expose all q ids in listing
      Test.countDocuments(filter),
    ]);

    return paginate(res, tests, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/tests/:slug ──────────────────────────────────────────
const getTest = async (req, res, next) => {
  try {
    const test = await Test.findOne({ slug: req.params.slug, isPublished: true })
      .populate({
        path: "sections.questions",
        select: "-correctAnswer -explanation", // hide answers until submitted
      });

    if (!test) return fail(res, "Test not found.", 404);

    // Premium gate
    if (test.isPremium && !req.user?.isPremium && req.user?.role !== "admin") {
      return fail(res, "This test requires a premium subscription.", 403);
    }

    return ok(res, test);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/tests/:slug/answers ──────────────────────────────────
// Only available after attempt is submitted — used by review screen
const getTestAnswers = async (req, res, next) => {
  try {
    const Attempt = require("../models/Attempt.model");
    const test = await Test.findOne({ slug: req.params.slug });
    if (!test) return fail(res, "Test not found.", 404);

    // Check user has a completed attempt
    const attempt = await Attempt.findOne({
      user: req.user._id,
      test: test._id,
      status: "completed",
    });
    if (!attempt) return fail(res, "Complete the test first to see answers.", 403);

    const fullTest = await Test.findById(test._id).populate({
      path: "sections.questions",
      select: "+correctAnswer +explanation",
    });

    return ok(res, fullTest);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/tests (admin) ───────────────────────────────────────
const createTest = async (req, res, next) => {
  try {
    const test = await Test.create({ ...req.body, createdBy: req.user._id });
    return created(res, test, "Test created.");
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/tests/:id (admin) ──────────────────────────────────
const updateTest = async (req, res, next) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!test) return fail(res, "Test not found.", 404);
    return ok(res, test, "Test updated.");
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/tests/:id (admin) ─────────────────────────────────
const deleteTest = async (req, res, next) => {
  try {
    await Test.findByIdAndDelete(req.params.id);
    return ok(res, null, "Test deleted.");
  } catch (err) {
    next(err);
  }
};

module.exports = { listTests, getTest, getTestAnswers, createTest, updateTest, deleteTest };
