require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const helmet   = require("helmet");
const morgan   = require("morgan");
const rateLimit = require("express-rate-limit");

const authRoutes     = require("./routes/auth.routes");
const userRoutes     = require("./routes/user.routes");
const testRoutes     = require("./routes/test.routes");
const questionRoutes = require("./routes/question.routes");
const attemptRoutes  = require("./routes/attempt.routes");
const courseRoutes   = require("./routes/course.routes");
const roadmapRoutes  = require("./routes/roadmap.routes");
const bugRoutes      = require("./routes/bug.routes");

const { errorHandler, notFound } = require("./middleware/error.middleware");

const app = express();

const { trackingMiddleware } = require("./middleware/analytics.middleware");
const analyticsRoutes = require("./routes/analytics.routes");

// ── Security ──────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan("dev"));

// ── CORS — allow all origins in dev, restrict in production ───────
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (mobile apps, Postman, curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    // In development allow everything
    if (process.env.NODE_ENV !== "production") return callback(null, true);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// Handle preflight for all routes
app.options("*", cors());

// ── Rate limiting ─────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", limiter);

// ── Body parsing ──────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(trackingMiddleware);
app.use(express.urlencoded({ extended: true }));

// ── Health check ──────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", env: process.env.NODE_ENV, timestamp: new Date() });
});

// ── Routes ────────────────────────────────────────────────────────
app.use("/api/auth",      authRoutes);
app.use("/api/users",     userRoutes);
app.use("/api/tests",     testRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/attempts",  attemptRoutes);
app.use("/api/courses",   courseRoutes);
app.use("/api/roadmap",   roadmapRoutes);
app.use("/api/bugs",      bugRoutes);
app.use("/api/analytics", require("./routes/analytics.routes"));

// ── Error handling ────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);


module.exports = app;
