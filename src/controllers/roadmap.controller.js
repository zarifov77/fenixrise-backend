const Roadmap = require("../models/Roadmap.model");
const { ok, fail } = require("../utils/response.utils");

// ── GET /api/roadmap ──────────────────────────────────────────────
const getRoadmap = async (req, res, next) => {
  try {
    let roadmap = await Roadmap.findOne({ user: req.user._id });
    if (!roadmap) {
      roadmap = await Roadmap.create({ user: req.user._id });
    }
    return ok(res, roadmap);
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/roadmap ────────────────────────────────────────────
const updateRoadmap = async (req, res, next) => {
  try {
    const allowed = [
      "goalDescription", "targetExam", "targetScore", "currentScore",
      "targetUniversities", "applicationDeadline", "totalWeeks", "startDate",
    ];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    updates.lastUpdated = new Date();

    const roadmap = await Roadmap.findOneAndUpdate(
      { user: req.user._id },
      updates,
      { new: true, upsert: true }
    );
    return ok(res, roadmap, "Roadmap updated.");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/roadmap/milestones ──────────────────────────────────
const addMilestone = async (req, res, next) => {
  try {
    const roadmap = await Roadmap.findOne({ user: req.user._id });
    if (!roadmap) return fail(res, "Roadmap not found.", 404);

    roadmap.milestones.push(req.body);
    roadmap.totalMilestones = roadmap.milestones.length;
    roadmap.lastUpdated = new Date();
    await roadmap.save();

    return ok(res, roadmap, "Milestone added.");
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/roadmap/milestones/:milestoneId ────────────────────
const updateMilestone = async (req, res, next) => {
  try {
    const roadmap = await Roadmap.findOne({ user: req.user._id });
    if (!roadmap) return fail(res, "Roadmap not found.", 404);

    const ms = roadmap.milestones.id(req.params.milestoneId);
    if (!ms) return fail(res, "Milestone not found.", 404);

    Object.assign(ms, req.body);

    if (req.body.isCompleted === true && !ms.completedAt) {
      ms.completedAt = new Date();
    }

    // Recalculate overall progress
    const completed = roadmap.milestones.filter((m) => m.isCompleted).length;
    roadmap.completedMilestones = completed;
    roadmap.progressPercent =
      roadmap.totalMilestones > 0
        ? Math.round((completed / roadmap.totalMilestones) * 100)
        : 0;
    roadmap.lastUpdated = new Date();

    await roadmap.save();
    return ok(res, roadmap, "Milestone updated.");
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/roadmap/milestones/:milestoneId ───────────────────
const deleteMilestone = async (req, res, next) => {
  try {
    const roadmap = await Roadmap.findOne({ user: req.user._id });
    roadmap.milestones.pull({ _id: req.params.milestoneId });
    roadmap.totalMilestones = roadmap.milestones.length;
    await roadmap.save();
    return ok(res, roadmap, "Milestone removed.");
  } catch (err) {
    next(err);
  }
};

module.exports = { getRoadmap, updateRoadmap, addMilestone, updateMilestone, deleteMilestone };
