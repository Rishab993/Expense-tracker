const DEVELOPMENT_FRONTEND_ORIGIN = "http://localhost:3001";

const getFrontendOrigin = () => {
  const configuredOrigin =
    process.env.FRONTEND_URL ||
    (process.env.NODE_ENV === "production"
      ? undefined
      : DEVELOPMENT_FRONTEND_ORIGIN);

  if (!configuredOrigin) {
    throw new Error("FRONTEND_URL must be configured in production");
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(configuredOrigin);
  } catch {
    throw new Error("FRONTEND_URL must be a valid origin");
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== configuredOrigin.replace(/\/$/, "")
  ) {
    throw new Error("FRONTEND_URL must contain only an origin");
  }

  return parsedOrigin.origin;
};

module.exports = { getFrontendOrigin };
