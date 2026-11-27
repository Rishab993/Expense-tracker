const { getFrontendOrigin } = require("../config/security");

const csrfProtection = (req, res, next) => {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    return next();
  }

  let requestOrigin = req.get("Origin");
  if (!requestOrigin) {
    const referer = req.get("Referer");
    if (referer) {
      try {
        requestOrigin = new URL(referer).origin;
      } catch {
        requestOrigin = undefined;
      }
    }
  }

  if (!requestOrigin || requestOrigin !== getFrontendOrigin()) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed",
    });
  }

  return next();
};

module.exports = { csrfProtection };
