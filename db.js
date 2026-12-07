const mongoose = require("mongoose");
require("dotenv").config({ override: true });

module.exports.connect = async () => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }

  try {
    await mongoose.connect(url);
    console.log("Database is connected");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const name = error instanceof Error ? error.name : "UnknownError";
    console.error(
      `MongoDB connection failed (${name}): ${message.split(url).join("[DATABASE_URL]")}`,
    );
    throw error;
  }
}