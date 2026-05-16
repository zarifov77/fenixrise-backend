const jwt = require("jsonwebtoken");
const User = require("../models/User.model");

/**
 * protect — verifies JWT and attaches req.user
 */
const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ error: "Not authorised — no token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password -refreshToken");

    if (!user || !user.isActive) {
      return res.status(401).json({ error: "User no longer exists or is inactive." });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expired. Please log in again." });
    }
    return res.status(401).json({ error: "Invalid token." });
  }
};

/**
 * restrictTo — role-based access control
 * Usage: restrictTo("admin"), restrictTo("admin", "mentor")
 */
const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: "You do not have permission to perform this action." });
  }
  next();
};

/**
 * requirePremium — blocks free-plan users from premium content
 */
const requirePremium = (req, res, next) => {
  if (!req.user.isPremium && req.user.role !== "admin") {
    return res.status(403).json({
      error: "This content requires a Rise or Phoenix subscription.",
      upgradeRequired: true,
    });
  }
  next();
};

/**
 * optionalAuth — attaches user if token present, doesn't block if not
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select("-password -refreshToken");
    }
  } catch (_) {
    // silently ignore — optionalAuth
  }
  next();
};

module.exports = { protect, restrictTo, requirePremium, optionalAuth };
