import mongoose from "mongoose";
import { disableMySQL, initMySQL, isMySQLMode } from "./mysql.js";

export const connectDB = async (mongoUri) => {
  if (isMySQLMode()) {
    try {
      await initMySQL();
      return;
    } catch (err) {
      console.error("❌ MySQL connection failed:", err.message);
      await disableMySQL();
      console.warn("⚠️  MySQL unavailable. Falling back to MongoDB (if configured).");
      process.env.DB_CLIENT = "mongo";
    }
  }

  if (!mongoUri) {
    console.warn("⚠️  No MONGO_URI configured. Server running WITHOUT database.");
    return;
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(mongoUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 5000, // Fail fast, don't hang
    });
    console.log("✅ MongoDB connected successfully");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    console.warn("⚠️  Server running WITHOUT database. Update MONGO_URI in .env");
    // Don't crash the process — let the server run so routes load
  }

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB runtime error:", err);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });
};

