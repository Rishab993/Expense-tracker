const express = require("express");
require("dotenv").config();
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const { getFrontendOrigin } = require("./config/security");
const { csrfProtection } = require("./middleware/csrf_middleware");
const { sanitizeMongoInput } = require("./middleware/sanitize_middleware");

const app = express();
const frontendOrigin = getFrontendOrigin();

// ---------------------------------------------------------------------------
// Security headers
// ---------------------------------------------------------------------------
app.use(helmet());

// ---------------------------------------------------------------------------
// CORS — allow the Next.js frontend origin with credentials (cookies)
// ---------------------------------------------------------------------------
app.use(
  cors({
    origin: (origin, callback) =>
      callback(null, !origin || origin === frontendOrigin),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

// ---------------------------------------------------------------------------
// Body & cookie parsing
// ---------------------------------------------------------------------------
app.use(express.json({ limit: "10kb" })); // cap request body size
app.use(sanitizeMongoInput);
app.use(cookieParser());
app.use(csrfProtection);

// ---------------------------------------------------------------------------
// Rate limiting — tighter limits on auth endpoints to slow brute-force
// ---------------------------------------------------------------------------
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,                   // 10 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again after 15 minutes.",
  },
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
const auth_routes = require("./routes/auth_routes");
const expense_routes = require("./routes/expense_routes");
const { protect } = require("./middleware/auth_middleware");

app.use("/api/auth", authLimiter, auth_routes);
app.use("/api/expenses", protect, expense_routes); // all expense routes require auth

app.get("/", (req, res) => {
  res.json({ success: true, message: "Expense Tracker API is running!" });
});

// ---------------------------------------------------------------------------
// 404 fallback
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Request body must contain valid JSON",
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large",
    });
  }

  return res.status(500).json({
    success: false,
    message: "An unexpected error occurred. Please try again later.",
  });
});

module.exports = app;
