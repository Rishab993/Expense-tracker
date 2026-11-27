const mongoSanitize = require("express-mongo-sanitize");

const sanitizeMongoInput = (req, res, next) => {
  const hasUnsafeKeys = [req.body, req.query, req.params].some((input) =>
    mongoSanitize.has(input)
  );

  if (hasUnsafeKeys) {
    return res.status(400).json({
      success: false,
      message: "Request contains invalid fields",
    });
  }

  return next();
};

module.exports = { sanitizeMongoInput };
