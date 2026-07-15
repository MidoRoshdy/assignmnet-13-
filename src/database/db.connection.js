import mongoose from "mongoose";
import { env } from "../../config/env.service.js";

export const connectDB = async () => {
  try {
    await mongoose.connect(env.mongodbUri);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.log("Error connecting to MongoDB", error);
    process.exit(1);
  }
};
