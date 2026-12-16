import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

if (!process.env.MONGO_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error("Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in .env first.");
}

await mongoose.connect(process.env.MONGO_URI);
const email = process.env.ADMIN_EMAIL.toLowerCase();
const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
const user = await User.findOneAndUpdate(
  { email, role: "admin" },
  {
    name: process.env.ADMIN_NAME || "Hospital Administrator",
    email,
    password,
    role: "admin",
    status: "approved"
  },
  { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
);

console.log(`Admin password updated for ${user.email}`);
await mongoose.disconnect();
