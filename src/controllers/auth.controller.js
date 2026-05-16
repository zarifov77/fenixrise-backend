const User   = require("../models/User.model");
const Roadmap = require("../models/Roadmap.model");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/jwt.utils");
const { ok, created, fail } = require("../utils/response.utils");

// ── POST /api/auth/register ───────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password, targetExam } = req.body;

    if (!name || !email || !password)
      return fail(res, "Name, email and password are required.", 400);

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return fail(res, "Email already registered.", 409);

    const user = new User({ name: name.trim(), email: email.toLowerCase().trim(), password });
    await user.save();

    // Auto-create roadmap
    await Roadmap.create({
      user: user._id,
      targetExam: targetExam || "SAT",
      totalMilestones: 0,
    });

    const accessToken  = signAccessToken(user._id);
    const refreshToken = signRefreshToken(user._id);

    // Save refresh token without re-hashing password
    await User.findByIdAndUpdate(user._id, { refreshToken, lastLoginAt: new Date() });

    return created(res, {
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    }, "Account created successfully.");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ──────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return fail(res, "Email and password are required.", 400);

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!user) return fail(res, "Invalid email or password.", 401);

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return fail(res, "Invalid email or password.", 401);

    if (!user.isActive) return fail(res, "Your account has been deactivated.", 403);

    const accessToken  = signAccessToken(user._id);
    const refreshToken = signRefreshToken(user._id);

    // Update tokens without touching password
    await User.findByIdAndUpdate(user._id, { refreshToken, lastLoginAt: new Date() });

    // Fetch clean user object
    const cleanUser = await User.findById(user._id);

    return ok(res, {
      user: cleanUser.toSafeJSON(),
      accessToken,
      refreshToken,
    }, "Logged in successfully.");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/refresh ────────────────────────────────────────
const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return fail(res, "Refresh token required.", 401);

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return fail(res, "Invalid or expired refresh token.", 401);
    }

    const user = await User.findById(decoded.id).select("+refreshToken");
    if (!user || user.refreshToken !== refreshToken)
      return fail(res, "Refresh token mismatch.", 401);

    const newAccessToken  = signAccessToken(user._id);
    const newRefreshToken = signRefreshToken(user._id);

    await User.findByIdAndUpdate(user._id, { refreshToken: newRefreshToken });

    return ok(res, { accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/logout ─────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    return ok(res, null, "Logged out successfully.");
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me ──────────────────────────────────────────────
const getMe = async (req, res) => {
  return ok(res, req.user.toSafeJSON());
};

// ── PATCH /api/auth/change-password ──────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return fail(res, "Current password is incorrect.", 401);

    user.password = newPassword;
    await user.save();

    return ok(res, null, "Password changed successfully.");
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, logout, getMe, changePassword };
