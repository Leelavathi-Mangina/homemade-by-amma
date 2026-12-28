const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

const User = require("../src/models/User");

async function main() {
  let stage = "Configuration";

  try {
    const profile = process.argv[2] || "local";

    if (!["local", "demo"].includes(profile)) {
      throw new Error("Invalid environment");
    }

    const expectedDatabase =
      profile === "demo"
        ? "homemade_by_amma_demo"
        : "homemade_by_amma";

    const envPath = path.join(
      __dirname,
      "..",
      profile === "demo" ? ".env.demo" : ".env"
    );

    const config = dotenv.parse(
      fs.readFileSync(envPath, "utf8")
    );

    const mongoUris = [
      ...new Set(
        Object.values(config).filter(
          (value) =>
            typeof value === "string" &&
            /^mongodb(?:\+srv)?:\/\//.test(value)
        )
      ),
    ];

    if (mongoUris.length !== 1) {
      console.error("Exactly one MongoDB connection URI is required.");
      process.exitCode = 1;
      return;
    }

    stage = "Input validation";

    const input = JSON.parse(
      fs.readFileSync(0, "utf8").trim()
    );

    const name = input.name?.trim() || "";
    const email = input.email?.trim().toLowerCase() || "";
    const phone = input.phone?.trim() || "";
    const password = input.password;

    if (name.length < 2 || name.length > 100) {
      console.error("Invalid name.");
      process.exitCode = 1;
      return;
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      console.error("Invalid email address.");
      process.exitCode = 1;
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      console.error("Invalid Indian mobile number.");
      process.exitCode = 1;
      return;
    }

    if (
      typeof password !== "string" ||
      password.length < 15 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      console.error(
        "Password must have at least 15 characters and at most 72 UTF-8 bytes."
      );

      process.exitCode = 1;
      return;
    }

    stage = "Database connection";

    await mongoose.connect(mongoUris[0], {
      serverSelectionTimeoutMS: 10000,
    });

    if (mongoose.connection.name !== expectedDatabase) {
      console.error("Unexpected database. No account created.");
      process.exitCode = 1;
      return;
    }

    console.log("Correct database verified: PASS");

    if (profile === "demo") {
      let denied = false;

      try {
        await mongoose.connection
          .getClient()
          .db("homemade_by_amma")
          .collection("orders")
          .findOne({ _id: null }, { projection: { _id: 1 } });
      } catch (error) {
        if (
          (error?.code === 13 || (error?.code === 8000 && error?.codeName === "AtlasError" && /not authorized on homemade_by_amma\s|not allowed to do action \[find\] on \[homemade_by_amma\.orders\]/i.test(String(error?.message || "")))) ||
          error.codeName === "Unauthorized"
        ) {
          denied = true;
        } else {
          throw error;
        }
      }

      if (!denied) {
        console.error("Unexpected development database access.");
        process.exitCode = 1;
        return;
      }

      console.log("Development database access denied: PASS");
    }

    stage = "Existing account verification";

    await User.init();

    const existingUser = await User.exists({ email });

    if (existingUser) {
      console.error(
        "Email already registered. No account was modified."
      );

      process.exitCode = 1;
      return;
    }

    stage = "Password hashing";

    const hashedPassword = await bcrypt.hash(password, 12);

    stage = "Administrator creation";

    await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Administrator created successfully.");
    console.log("Password stored securely as a bcrypt hash.");
    console.log("Role: admin");
  } catch (error) {
    if (error.code === 11000) {
      console.error("Account already exists.");
    } else {
      console.error(`Administrator creation failed at: ${stage}`);
    }

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
