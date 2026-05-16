const Attempt = require("../models/Attempt.model");
const Test = require("../models/Test.model");
const Question = require("../models/Question.model");
const User = require("../models/User.model");
const { ok, created, fail } = require("../utils/response.utils");

// ── POST /api/attempts/start ──────────────────────────────────────
const startAttempt = async (req, res, next) => {
  try {
    const { testId } = req.body;

    const test = await Test.findById(testId);
    if (!test || !test.isPublished) return fail(res, "Test not found.", 404);

    // Premium gate
    if (test.isPremium && !req.user.isPremium && req.user.role !== "admin") {
      return fail(res, "Premium subscription required.", 403);
    }

    // Check for existing in-progress attempt
    const existing = await Attempt.findOne({
      user: req.user._id,
      test: testId,
      status: "in_progress",
    });
    if (existing) return ok(res, existing, "Resuming existing attempt.");

    const attempt = await Attempt.create({
      user: req.user._id,
      test: testId,
      status: "in_progress",
      startedAt: new Date(),
    });

    return created(res, attempt, "Attempt started.");
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/attempts/:id/answer ───────────────────────────────
// Save a single answer (called on every question change — autosave)
const saveAnswer = async (req, res, next) => {
  try {
    const { questionId, sectionIndex, givenAnswer, isFlagged, timeSpentSeconds } = req.body;

    const attempt = await Attempt.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: "in_progress",
    });
    if (!attempt) return fail(res, "Active attempt not found.", 404);

    // Upsert the answer entry
    const existing = attempt.answers.find(
      (a) => a.question.toString() === questionId
    );
    if (existing) {
      existing.givenAnswer = givenAnswer;
      if (isFlagged !== undefined) existing.isFlagged = isFlagged;
      if (timeSpentSeconds !== undefined) existing.timeSpentSeconds = timeSpentSeconds;
    } else {
      attempt.answers.push({ question: questionId, sectionIndex, givenAnswer, isFlagged, timeSpentSeconds });
    }

    await attempt.save();
    return ok(res, { saved: true });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/attempts/:id/submit ─────────────────────────────────
const submitAttempt = async (req, res, next) => {
  try {
    const attempt = await Attempt.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!attempt) return fail(res, "Attempt not found.", 404);
    if (attempt.status === "completed") return ok(res, attempt, "Already submitted.");

    const test = await Test.findById(attempt.test).populate("sections.questions");
    if (!test) return fail(res, "Test not found.", 404);

    // ── Grade every question ──────────────────────────────────────
    let totalPoints = 0;
    let earnedPoints = 0;
    const sectionScores = [];

    test.sections.forEach((section, sIdx) => {
      let sectionCorrect = 0;
      const sectionTotal = section.questions.length;

      section.questions.forEach((q) => {
        totalPoints += q.points;
        const answerEntry = attempt.answers.find(
          (a) => a.question.toString() === q._id.toString()
        );
        if (!answerEntry) return;

        const correct = gradeAnswer(q, answerEntry.givenAnswer);
        answerEntry.isCorrect = correct;

        if (correct) {
          answerEntry.pointsEarned = q.points;
          earnedPoints += q.points;
          sectionCorrect++;

          // Update question stats
          Question.findByIdAndUpdate(q._id, {
            $inc: { timesAnswered: 1, timesCorrect: 1 },
          }).exec();
        } else {
          answerEntry.pointsEarned = 0;
          Question.findByIdAndUpdate(q._id, {
            $inc: { timesAnswered: 1 },
          }).exec();
        }
      });

      sectionScores.push({
        sectionIndex: sIdx,
        sectionTitle: section.title,
        correctCount: sectionCorrect,
        totalCount: sectionTotal,
        percentageScore: sectionTotal > 0 ? Math.round((sectionCorrect / sectionTotal) * 100) : 0,
      });
    });

    const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

    attempt.status = "completed";
    attempt.submittedAt = new Date();
    attempt.timeTakenSeconds = Math.round(
      (new Date() - attempt.startedAt) / 1000
    );
    attempt.score = { raw: earnedPoints, percentage };
    attempt.sectionScores = sectionScores;

    await attempt.save();

    // Update test stats (fire-and-forget)
    Test.findByIdAndUpdate(test._id, {
      $inc: { totalAttempts: 1 },
      $set: { averageScore: percentage }, // simplified; in prod use aggregation
    }).exec();

    return ok(res, attempt, "Test submitted successfully.");
  } catch (err) {
    next(err);
  }
};

// ── GET /api/attempts/:id/review ──────────────────────────────────
const reviewAttempt = async (req, res, next) => {
  try {
    const attempt = await Attempt.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: "completed",
    })
      .populate("test", "title examType maxScore sections")
      .populate("answers.question");

    if (!attempt) return fail(res, "Completed attempt not found.", 404);
    return ok(res, attempt);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/attempts (user's history) ───────────────────────────
const listAttempts = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({
      user: req.user._id,
      status: { $in: ["completed", "in_progress"] },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("test", "title examType category coverImage");

    return ok(res, attempts);
  } catch (err) {
    next(err);
  }
};

// ── Helpers ───────────────────────────────────────────────────────
function gradeAnswer(question, givenAnswer) {
  if (givenAnswer === null || givenAnswer === undefined) return false;

  const correct = question.correctAnswer;

  switch (question.type) {
    case "mcq":
    case "true_false":
      return String(givenAnswer).trim().toUpperCase() === String(correct).trim().toUpperCase();

    case "multi_select":
      if (!Array.isArray(givenAnswer) || !Array.isArray(correct)) return false;
      const givenSorted = [...givenAnswer].map(String).sort().join(",");
      const correctSorted = [...correct].map(String).sort().join(",");
      return givenSorted === correctSorted;

    case "fill_blank":
    case "short_answer":
      if (Array.isArray(correct)) {
        return correct.some(
          (c) => String(givenAnswer).trim().toLowerCase() === String(c).trim().toLowerCase()
        );
      }
      return String(givenAnswer).trim().toLowerCase() === String(correct).trim().toLowerCase();

    case "essay":
      return null; // graded manually / by AI

    default:
      return false;
  }
}

module.exports = { startAttempt, saveAnswer, submitAttempt, reviewAttempt, listAttempts };
