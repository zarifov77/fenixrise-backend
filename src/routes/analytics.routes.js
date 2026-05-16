const router  = require("express").Router();
const Analytics = require("../models/Analytics.model");

// ── Simple auth check (reads JWT directly, no middleware dependency issues) ──
const jwt = require("jsonwebtoken");

const requireAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "No token" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "admin") return res.status(403).json({ error: "Admin only" });
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

const requireAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "No token" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

// GET /api/analytics/overview
router.get("/overview", requireAdmin, async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const thirtyDaysAgo = daysAgo(30);

    const [totalEvents, todayLogins, totalTests, avgScoreRes] = await Promise.all([
      Analytics.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Analytics.countDocuments({ event: "login", date: today }),
      Analytics.countDocuments({ event: "test_finished" }),
      Analytics.aggregate([
        { $match: { event: "test_finished", "metadata.score": { $exists: true } } },
        { $group: { _id: null, avg: { $avg: "$metadata.score" } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalEvents,
        todayLogins,
        totalTests,
        avgScore: Math.round(avgScoreRes[0]?.avg || 0),
      },
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/analytics/dau?days=30
router.get("/dau", requireAdmin, async (req, res) => {
  try {
    const days = Number(req.query.days) || 30;
    const data = await Analytics.aggregate([
      { $match: { event: "login", createdAt: { $gte: daysAgo(days) } } },
      { $group: { _id: "$date", count: { $addToSet: "$userId" } } },
      { $project: { date: "$_id", count: { $size: "$count" }, _id: 0 } },
      { $sort: { date: 1 } },
    ]);
    res.json({ success: true, data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/analytics/registrations?days=30
router.get("/registrations", requireAdmin, async (req, res) => {
  try {
    const days = Number(req.query.days) || 30;
    const data = await Analytics.aggregate([
      { $match: { event: "register", createdAt: { $gte: daysAgo(days) } } },
      { $group: { _id: "$date", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/analytics/tests?days=30
router.get("/tests", requireAdmin, async (req, res) => {
  try {
    const days = Number(req.query.days) || 30;
    const data = await Analytics.aggregate([
      { $match: { event: "test_finished", createdAt: { $gte: daysAgo(days) } } },
      { $group: { _id: "$date", count: { $sum: 1 }, avgScore: { $avg: "$metadata.score" } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/analytics/events
router.get("/events", requireAdmin, async (req, res) => {
  try {
    const days = Number(req.query.days) || 30;
    const data = await Analytics.aggregate([
      { $match: { createdAt: { $gte: daysAgo(days) } } },
      { $group: { _id: "$event", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    res.json({ success: true, data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/analytics/top-users
router.get("/top-users", requireAdmin, async (req, res) => {
  try {
    const data = await Analytics.aggregate([
      { $match: { userId: { $ne: null } } },
      { $group: { _id: "$userId", events: { $sum: 1 }, email: { $first: "$userEmail" } } },
      { $sort: { events: -1 } },
      { $limit: 10 },
    ]);
    res.json({ success: true, data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/analytics/plans
router.get("/plans", requireAdmin, async (req, res) => {
  try {
    const data = await Analytics.aggregate([
      { $match: { event: "login", userId: { $ne: null } } },
      { $group: { _id: "$userPlan", users: { $addToSet: "$userId" } } },
      { $project: { plan: "$_id", users: { $size: "$users" }, _id: 0 } },
    ]);
    res.json({ success: true, data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/analytics/track (from frontend, any auth user)
router.post("/track", requireAuth, async (req, res) => {
  try {
    const { event, metadata } = req.body;
    const allowed = [
      "whiteboard_created", "whiteboard_opened",
      "note_created", "note_edited",
      "advisor_message_sent", "university_favourited",
      "roadmap_day_completed", "course_lesson_watched",
      "study_time", "page_view",
    ];
    if (!allowed.includes(event))
      return res.status(400).json({ error: "Event not allowed" });

    const now = new Date();
    await Analytics.create({
      event,
      userId:    req.user.id || req.user._id,
      userEmail: req.user.email,
      userPlan:  req.user.plan || "free",
      metadata:  metadata || {},
      createdAt: now,
      date:      now.toISOString().split("T")[0],
      hour:      now.getHours(),
      dayOfWeek: now.getDay(),
      ip:        req.headers["x-forwarded-for"] || req.socket?.remoteAddress,
    });

    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;