function getRuntimeConfig(env = process.env) {
  const isProduction = env.NODE_ENV === "production";

  const frontendOrigin =
    env.FRONTEND_ORIGIN ||
    (isProduction ? "" : "http://localhost:3000");

  let parsedOrigin;

  try {
    parsedOrigin = new URL(frontendOrigin);
  } catch {
    throw new Error("Invalid FRONTEND_ORIGIN configuration");
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== frontendOrigin
  ) {
    throw new Error("FRONTEND_ORIGIN must be an exact HTTP origin");
  }

  if (isProduction && parsedOrigin.protocol !== "https:") {
    throw new Error("Production frontend must use HTTPS");
  }

  const proxySetting = env.TRUST_PROXY_HOPS ?? "0";

  if (!["0", "1"].includes(proxySetting)) {
    throw new Error("Invalid TRUST_PROXY_HOPS configuration");
  }

  if (isProduction) {
    if (!env.MONGODB_URI) {
      throw new Error("MONGODB_URI is required");
    }

    if (env.EXPECTED_DATABASE_NAME !== "homemade_by_amma_demo") {
      throw new Error("An isolated demo database is required");
    }

    if (Buffer.byteLength(env.JWT_SECRET || "", "utf8") < 32) {
      throw new Error("Production JWT_SECRET is too short");
    }

    if (
      !env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") ||
      !env.RAZORPAY_KEY_SECRET ||
      !env.RAZORPAY_WEBHOOK_SECRET
    ) {
      throw new Error("Razorpay test credentials are required");
    }
  }

  return {
    isProduction,
    frontendOrigin,
    databaseName: env.EXPECTED_DATABASE_NAME || undefined,
    trustProxyHops: Number(proxySetting),
  };
}

module.exports = getRuntimeConfig;
