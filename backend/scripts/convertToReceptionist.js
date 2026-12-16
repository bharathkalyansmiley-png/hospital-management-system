import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

if (!process.env.MONGO_URI) throw new Error("Set MONGO_URI in .env first.");

await mongoose.connect(process.env.MONGO_URI);
const email = "bharathkalyanjallarapu@gmail.com";
const password = await bcrypt.hash("kalyanrock", 12);

const existing = await User.findOne({ email });
if (existing) {
  existing.name = "Bharath Kalyan";
  existing.password = password;
  existing.role = "receptionist";
  existing.status = "approved";
  existing.active = true;
  await existing.save();
} else {
  await User.create({
    name: "Bharath Kalyan",
    email,
    password,
    role: "receptionist",
    status: "approved",
    active: true
  });
}

console.log(`Converted/created receptionist: ${email}`);
await mongoose.disconnect();
