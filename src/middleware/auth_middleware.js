const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/user_model");

/**
 * Verifies the HttpOnly auth_token cookie and attaches req.user.
 * Returns 401 for missing, expired or tampered tokens.
 */
const protect = async (req, res, next) => {
  const token = req.cookies && req.cookies.auth_token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated. Please log in.",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please log in again.",
    });
  }

  if (
    !decoded ||
    typeof decoded.userId !== "string" ||
    !mongoose.Types.ObjectId.isValid(decoded.userId) ||
    !Number.isInteger(decoded.tokenVersion)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please log in again.",
    });
  }

  const user = await User.findById(decoded.userId).select("+tokenVersion");
  if (!user || decoded.tokenVersion !== (user.tokenVersion || 0)) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please log in again.",
    });
  }

  req.user = user;
  return next();
};

module.exports = { protect };
