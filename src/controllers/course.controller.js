const Course = require("../models/Course.model");
const User = require("../models/User.model");
const { ok, created, fail, paginate } = require("../utils/response.utils");

// ── GET /api/courses ──────────────────────────────────────────────
const listCourses = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip  = (page - 1) * limit;

    const filter = { isPublished: true };
    if (req.query.examType) filter.examType = req.query.examType;
    if (req.query.level)    filter.level    = req.query.level;

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .select("-modules.lessons.articleContent")
        .sort({ isFeatured: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("instructor", "name avatar"),
      Course.countDocuments(filter),
    ]);

    return paginate(res, courses, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/courses/:slug ────────────────────────────────────────
const getCourse = async (req, res, next) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug, isPublished: true })
      .populate("instructor", "name avatar profile.bio");

    if (!course) return fail(res, "Course not found.", 404);

    // Hide lesson content for premium courses unless enrolled or premium
    const isEnrolled = req.user?.enrolledCourses?.some(
      (ec) => ec.course.toString() === course._id.toString()
    );
    const hasAccess = isEnrolled || req.user?.isPremium || req.user?.role === "admin";

    if (!hasAccess && course.isPremium) {
      // Strip lesson content but keep structure
      course.modules = course.modules.map((mod) => ({
        ...mod.toObject(),
        lessons: mod.lessons.map((l) => ({
          ...l.toObject(),
          videoUrl: l.isFree ? l.videoUrl : null,
          articleContent: l.isFree ? l.articleContent : null,
        })),
      }));
    }

    return ok(res, { course, hasAccess });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/courses/:id/enroll ──────────────────────────────────
const enroll = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return fail(res, "Course not found.", 404);

    const user = await User.findById(req.user._id);
    const alreadyEnrolled = user.enrolledCourses.some(
      (ec) => ec.course.toString() === course._id.toString()
    );
    if (alreadyEnrolled) return ok(res, null, "Already enrolled.");

    if (course.isPremium && !user.isPremium && user.role !== "admin") {
      return fail(res, "Premium subscription required to enroll.", 403);
    }

    user.enrolledCourses.push({ course: course._id });
    await user.save({ validateBeforeSave: false });

    await Course.findByIdAndUpdate(course._id, { $inc: { totalEnrolled: 1 } });

    return ok(res, null, "Enrolled successfully.");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/courses (admin) ─────────────────────────────────────
const createCourse = async (req, res, next) => {
  try {
    const course = await Course.create({ ...req.body, instructor: req.user._id });
    return created(res, course, "Course created.");
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/courses/:id (admin) ────────────────────────────────
const updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!course) return fail(res, "Course not found.", 404);
    return ok(res, course, "Course updated.");
  } catch (err) {
    next(err);
  }
};

module.exports = { listCourses, getCourse, enroll, createCourse, updateCourse };
