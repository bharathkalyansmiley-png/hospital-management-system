import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import User from "../models/User.js";

if (!process.env.MONGO_URI || !process.env.ADMIN_EMAIL) {
  throw new Error("Set MONGO_URI and ADMIN_EMAIL in .env first.");
}

await mongoose.connect(process.env.MONGO_URI);
const email = process.env.ADMIN_EMAIL.toLowerCase();
let admin = await User.findOne({ role: "admin", email });

if (!admin) {
  admin = await User.findOne({ role: "admin" });
  if (!admin) throw new Error("No admin account exists.");
  admin.email = email;
  await admin.save();
}

admin.status = "approved";
admin.active = true;
await admin.save();
console.log(`Admin email updated to ${admin.email}`);
await mongoose.disconnect();
