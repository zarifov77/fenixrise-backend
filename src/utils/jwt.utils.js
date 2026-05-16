const jwt = require("jsonwebtoken");

const signAccessToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const signRefreshToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET + "_refresh", {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  });

const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET + "_refresh");

module.exports = { signAccessToken, signRefreshToken, verifyRefreshToken };
