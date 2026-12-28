const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");

const getRuntimeConfig = require("./config/runtime");
const ApiResponse = require("./utils/ApiResponse");

const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const businessSettingsRoutes = require("./routes/businessSettingsRoutes");
const enquiryRoutes = require("./routes/enquiryRoutes");

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const { handleRazorpayWebhook } = require(
  "./controllers/webhookController"
);

const app = express();

const runtime = getRuntimeConfig();

app.disable("x-powered-by");

app.set(
  "trust proxy",
  runtime.isProduction ? runtime.trustProxyHops : "loopback"
);

// Webhook requires the original, unparsed request body.

app.post(
  "/api/payments/webhook",
  express.raw({
    type: "application/json",
    limit: "100kb",
    inflate: false,
  }),
  handleRazorpayWebhook
);

// Prevent unexpected browser origins and cross-origin mutations.

app.use((req, res, next) => {
  const origin = req.get("Origin");

  const isMutation =
    !["GET", "HEAD", "OPTIONS"].includes(req.method);

  if (
    (origin && origin !== runtime.frontendOrigin) ||
    (runtime.isProduction && isMutation && !origin)
  ) {
    return res.status(403).json(
      new ApiResponse(false, "Request origin not allowed")
    );
  }

  next();
});

app.use(
  cors({
    origin: runtime.frontendOrigin,
    credentials: true,
  })
);

app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("X-Content-Type-Options", "nosniff");
  next();
});

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  handler: (req, res) => {
    res.status(429).json(
      new ApiResponse(
        false,
        "Too many authentication requests. Try again later."
      )
    );
  },
});

app.use(
  ["/api/auth/login", "/api/auth/register"],
  authLimiter
);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Homemade by Amma API is running",
  });
});

app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/business-settings", businessSettingsRoutes);
app.use("/api/enquiries", enquiryRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
