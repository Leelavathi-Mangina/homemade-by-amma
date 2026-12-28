const mongoose = require("mongoose");

async function connectDB(runtime) {
  if (!process.env.MONGODB_URI) {
    throw new Error("MongoDB configuration is missing");
  }

  const options = {
    serverSelectionTimeoutMS: 10000,
  };

  if (runtime.databaseName) {
    options.dbName = runtime.databaseName;
  }

  await mongoose.connect(process.env.MONGODB_URI, options);

  if (
    runtime.databaseName &&
    mongoose.connection.name !== runtime.databaseName
  ) {
    await mongoose.disconnect();
    throw new Error("Unexpected database connected");
  }

  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
