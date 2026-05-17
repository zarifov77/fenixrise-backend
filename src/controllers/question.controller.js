const Question = require("../models/Question.model");
const { ok, created, fail, paginate } = require("../utils/response.utils");

// ── GET /api/questions ────────────────────────────────────────────
const listQuestions = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip  = (page - 1) * limit;

    const filter = { isActive: true };
    if (req.query.examType)   filter.examType   = req.query.examType;
    if (req.query.topic)      filter.topic      = req.query.topic;
    if (req.query.subtopic)   filter.subtopic   = req.query.subtopic;
    if (req.query.section)    filter.section    = req.query.section;
    if (req.query.type)       filter.type       = req.query.type;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    if (req.query.tags)       filter.tags = { $in: req.query.tags.split(",") };

    const [questions, total] = await Promise.all([
      Question.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Question.countDocuments(filter),
    ]);

    return paginate(res, questions, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/questions/:id ────────────────────────────────────────
const getQuestion = async (req, res, next) => {
  try {
    const q = await Question.findById(req.params.id);
    if (!q) return fail(res, "Question not found.", 404);
    return ok(res, q);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/questions (admin) ───────────────────────────────────
const createQuestion = async (req, res, next) => {
  try {
    const q = await Question.create({ ...req.body, createdBy: req.user._id });
    return created(res, q, "Question created.");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/questions/bulk (admin) ─────────────────────────────
// Insert many questions at once from a JSON array
const bulkCreateQuestions = async (req, res, next) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return fail(res, "Provide a non-empty array of questions.");
    }

    const docs = questions.map((q) => ({ ...q, createdBy: req.user._id }));
    const inserted = await Question.insertMany(docs, { ordered: false });
    return created(res, { count: inserted.length }, `${inserted.length} questions inserted.`);
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/questions/:id (admin) ─────────────────────────────
const updateQuestion = async (req, res, next) => {
  try {
    const q = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!q) return fail(res, "Question not found.", 404);
    return ok(res, q, "Question updated.");
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/questions/:id (admin) ────────────────────────────
const deleteQuestion = async (req, res, next) => {
  try {
    await Question.findByIdAndUpdate(req.params.id, { isActive: false });
    return ok(res, null, "Question deactivated.");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listQuestions, getQuestion, createQuestion,
  bulkCreateQuestions, updateQuestion, deleteQuestion,
};
