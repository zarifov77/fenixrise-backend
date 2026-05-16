const Analytics = require("../models/Analytics.model");

// ── In-memory batch queue (avoids writing every single event immediately) ──
const BATCH_SIZE    = 50;   // flush when queue hits 50 events
const BATCH_INTERVAL = 10000; // flush every 10 seconds regardless

let queue = [];
let flushTimer = null;

// ── Flush queue to MongoDB ────────────────────────────────────────
const flush = async () => {
  if (queue.length === 0) return;
  const batch = [...queue];
  queue = [];
  try {
    await Analytics.insertMany(batch, { ordered: false });
    console.log(`📊 Analytics: flushed ${batch.length} events`);
  } catch (err) {
    console.error("Analytics flush error:", err.message);
    // Put failed events back (optional — remove if you don't want retries)
    // queue = [...batch, ...queue];
  }
};

// ── Start periodic flush timer ────────────────────────────────────
const startFlushTimer = () => {
  if (flushTimer) return;
  flushTimer = setInterval(flush, BATCH_INTERVAL);
  // Flush on process exit
  process.on("beforeExit", flush);
  process.on("SIGTERM",    flush);
};

// ── Core track function ───────────────────────────────────────────
const track = (event, userId, metadata = {}, req = null) => {
  const now = new Date();

  const entry = {
    event,
    userId:    userId    || null,
    userEmail: metadata.userEmail || null,
    userPlan:  metadata.userPlan  || "free",
    metadata:  {
      testId:            metadata.testId,
      testTitle:         metadata.testTitle,
      examType:          metadata.examType,
      score:             metadata.score,
      timeTaken:         metadata.timeTaken,
      questionsTotal:    metadata.questionsTotal,
      questionsCorrect:  metadata.questionsCorrect,
      page:              metadata.page,
      referrer:          metadata.referrer,
      duration:          metadata.duration,
      extra:             metadata.extra,
    },
    createdAt: now,
    date:      now.toISOString().split("T")[0],
    hour:      now.getHours(),
    dayOfWeek: now.getDay(),
    ip:        req ? (req.headers["x-forwarded-for"] || req.socket?.remoteAddress) : null,
    userAgent: req ? req.headers["user-agent"] : null,
  };

  queue.push(entry);

  // Flush immediately if batch is full
  if (queue.length >= BATCH_SIZE) flush();

  // Start timer if not running
  startFlushTimer();
};

// ── Aggregation helpers for admin dashboard ───────────────────────

// Total events count by type in date range
const getEventCounts = async (startDate, endDate) => {
  return Analytics.aggregate([
    { $match: { createdAt: { $gte: new Date(startDate), $lte: new Date(endDate) } } },
    { $group: { _id: "$event", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
};

// Daily active users
const getDailyActiveUsers = async (days = 30) => {
  const start = new Date();
  start.setDate(start.getDate() - days);
  return Analytics.aggregate([
    { $match: { event: "login", createdAt: { $gte: start } } },
    { $group: { _id: "$date", users: { $addToSet: "$userId" } } },
    { $project: { date: "$_id", count: { $size: "$users" }, _id: 0 } },
    { $sort: { date: 1 } },
  ]);
};

// New registrations per day
const getDailyRegistrations = async (days = 30) => {
  const start = new Date();
  start.setDate(start.getDate() - days);
  return Analytics.aggregate([
    { $match: { event: "register", createdAt: { $gte: start } } },
    { $group: { _id: "$date", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
};

// Tests taken per day
const getDailyTests = async (days = 30) => {
  const start = new Date();
  start.setDate(start.getDate() - days);
  return Analytics.aggregate([
    { $match: { event: "test_finished", createdAt: { $gte: start } } },
    { $group: {
      _id: "$date",
      count:    { $sum: 1 },
      avgScore: { $avg: "$metadata.score" },
    }},
    { $sort: { _id: 1 } },
  ]);
};

// Top users by activity
const getTopUsers = async (limit = 10) => {
  return Analytics.aggregate([
    { $match: { userId: { $ne: null } } },
    { $group: { _id: "$userId", events: { $sum: 1 }, email: { $first: "$userEmail" } } },
    { $sort: { events: -1 } },
    { $limit: limit },
  ]);
};

// Plan distribution
const getPlanDistribution = async () => {
  return Analytics.aggregate([
    { $match: { event: "login" } },
    { $group: { _id: "$userPlan", count: { $addToSet: "$userId" } } },
    { $project: { plan: "$_id", users: { $size: "$count" }, _id: 0 } },
  ]);
};

// Hourly activity heatmap
const getHourlyHeatmap = async () => {
  return Analytics.aggregate([
    { $group: { _id: { hour: "$hour", day: "$dayOfWeek" }, count: { $sum: 1 } } },
    { $sort: { "_id.day": 1, "_id.hour": 1 } },
  ]);
};

// User retention (users who logged in on multiple days)
const getRetentionStats = async () => {
  return Analytics.aggregate([
    { $match: { event: "login", userId: { $ne: null } } },
    { $group: { _id: "$userId", days: { $addToSet: "$date" } } },
    { $project: { activeDays: { $size: "$days" } } },
    { $group: {
      _id: null,
      avgActiveDays: { $avg: "$activeDays" },
      usersWithMultipleDays: { $sum: { $cond: [{ $gt: ["$activeDays", 1] }, 1, 0] } },
      totalUsers: { $sum: 1 },
    }},
  ]);
};

// Overview stats for admin dashboard
const getOverviewStats = async () => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const today = new Date().toISOString().split("T")[0];

  const [
    totalEvents,
    todayLogins,
    totalTests,
    avgScore,
  ] = await Promise.all([
    Analytics.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    Analytics.countDocuments({ event: "login", date: today }),
    Analytics.countDocuments({ event: "test_finished" }),
    Analytics.aggregate([
      { $match: { event: "test_finished", "metadata.score": { $exists: true } } },
      { $group: { _id: null, avg: { $avg: "$metadata.score" } } },
    ]),
  ]);

  return {
    totalEvents,
    todayLogins,
    totalTests,
    avgScore: Math.round(avgScore[0]?.avg || 0),
  };
};

module.exports = {
  track,
  flush,
  getEventCounts,
  getDailyActiveUsers,
  getDailyRegistrations,
  getDailyTests,
  getTopUsers,
  getPlanDistribution,
  getHourlyHeatmap,
  getRetentionStats,
  getOverviewStats,
};
