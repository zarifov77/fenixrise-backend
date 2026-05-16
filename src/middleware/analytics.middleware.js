const { track } = require("../services/analytics.service");

// ── Auto-track all API requests ───────────────────────────────────
const trackingMiddleware = (req, res, next) => {
  // Skip health checks and static files
  if (req.path === "/health" || req.path.includes(".")) return next();

  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const user     = req.user;

    // Only track successful responses
    if (res.statusCode >= 400) return;

    const meta = {
      userEmail: user?.email,
      userPlan:  user?.plan,
      page:      req.path,
      duration,
    };

    // Auto-detect events from routes
    const method = req.method;
    const path   = req.path;

    if (method === "POST" && path.includes("/auth/login"))
      track("login", user?._id, meta, req);

    else if (method === "POST" && path.includes("/auth/logout"))
      track("logout", user?._id, meta, req);

    else if (method === "POST" && path.includes("/auth/register"))
      track("register", user?._id, meta, req);

    else if (method === "POST" && path.includes("/attempts") && !path.includes("submit"))
      track("test_started", user?._id, meta, req);

    else if (method === "POST" && path.includes("/attempts") && path.includes("submit"))
      track("test_finished", user?._id, meta, req);
  });

  next();
};

// ── Manual event tracker (use in controllers) ─────────────────────
const trackEvent = (event, metadata = {}) => (req, res, next) => {
  try {
    const user = req.user;
    track(event, user?._id, {
      userEmail: user?.email,
      userPlan:  user?.plan,
      ...metadata,
    }, req);
  } catch (e) {
    // Never block requests for analytics errors
    console.error("Track event error:", e.message);
  }
  next();
};

module.exports = { trackingMiddleware, trackEvent };
