const jwt = require("jsonwebtoken");
const User = require("../models/user_model");

const COOKIE_NAME = "auth_token";
const AUTH_FIELDS = ["name", "email", "password"];
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});

const generateToken = (user) =>
  jwt.sign(
    { userId: String(user._id), tokenVersion: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: "7d", algorithm: "HS256" }
  );

const hasOnlyFields = (body, allowedFields) =>
  body &&
  typeof body === "object" &&
  !Array.isArray(body) &&
  Object.keys(body).every((field) => allowedFields.includes(field));

// ---------------------------------------------------------------------------
// POST /api/auth/register
// ---------------------------------------------------------------------------
const register = async (req, res) => {
  try {
    if (!hasOnlyFields(req.body, AUTH_FIELDS)) {
      return res.status(400).json({
        success: false,
        message: "Request contains invalid fields",
      });
    }

    const { name, email, password } = req.body;

    if (typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({ success: false, message: "Name is required" });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ success: false, message: "Name is too long" });
    }
    if (typeof email !== "string" || email.trim() === "") {
      return res.status(400).json({ success: false, message: "Email is required" });
    }
    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }
    if (typeof password !== "string" || password.length === 0) {
      return res.status(400).json({ success: false, message: "Password is required" });
    }
    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be 8-72 bytes long",
      });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
    });

    const token = generateToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Please provide valid account details",
      });
    }
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// POST /api/auth/login
// ---------------------------------------------------------------------------
const login = async (req, res) => {
  try {
    if (!hasOnlyFields(req.body, ["email", "password"])) {
      return res.status(400).json({
        success: false,
        message: "Request contains invalid fields",
      });
    }

    const { email, password } = req.body;

    if (typeof email !== "string" || email.trim() === "") {
      return res.status(400).json({ success: false, message: "Email is required" });
    }
    if (typeof password !== "string" || password.length === 0) {
      return res.status(400).json({ success: false, message: "Password is required" });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password +tokenVersion");

    if (
      Buffer.byteLength(password, "utf8") > 72 ||
      !user ||
      !(await user.comparePassword(password))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      data: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// POST /api/auth/logout
// ---------------------------------------------------------------------------
const logout = (req, res) => {
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
  return req.user
    .save()
    .then(() => {
      res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
      });
      return res
        .status(200)
        .json({ success: true, message: "Logged out successfully" });
    })
    .catch(() =>
      res.status(500).json({
        success: false,
        message: "An unexpected error occurred. Please try again later.",
      })
    );
};

// ---------------------------------------------------------------------------
// GET /api/auth/me  (requires protect middleware)
// ---------------------------------------------------------------------------
const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    data: { _id: req.user._id, name: req.user.name, email: req.user.email },
  });
};

module.exports = { register, login, logout, getMe };
