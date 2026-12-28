require("dotenv").config();

const connectDB = require("./src/config/db");
const getRuntimeConfig = require("./src/config/runtime");

async function start() {
  let runtime;

  try {
    runtime = getRuntimeConfig();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  try {
    await connectDB(runtime);
  } catch {
    console.error("MongoDB connection failed. Server not started.");
    process.exit(1);
  }

  const app = require("./src/app");

  const PORT = process.env.PORT || 5000;

  const HOST = runtime.isProduction
    ? "0.0.0.0"
    : "127.0.0.1";

  app.listen(PORT, HOST, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start();
