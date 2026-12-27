const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

//app.use(cors());

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);

const { handleRazorpayWebhook } = require(
  "./controllers/webhookController"
);

app.post(
  "/api/payments/webhook",
  express.raw({
    type: "application/json",
    limit: "100kb",
    inflate: false,
  }),
  handleRazorpayWebhook
);

app.use(express.json());

app.use(cookieParser());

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
app.use("/api/business-settings", require("./routes/businessSettingsRoutes"));
app.use("/api/enquiries", require("./routes/enquiryRoutes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
