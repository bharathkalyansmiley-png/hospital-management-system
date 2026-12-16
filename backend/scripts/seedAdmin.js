import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

if (!process.env.MONGO_URI || !process.env.ADMIN_PASSWORD || !process.env.ADMIN_MOBILE) {
  throw new Error("Set MONGO_URI, ADMIN_PASSWORD and ADMIN_MOBILE in .env first.");
}
const email = (process.env.ADMIN_EMAIL || "receptionist@hospital.local").trim().toLowerCase();
const mobileDigits = process.env.ADMIN_MOBILE.replace(/\D/g, "");
const mobile = mobileDigits.length === 10 ? `91${mobileDigits}` : mobileDigits;
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error("ADMIN_EMAIL must be a valid email address.");
}
if (!/^91[6-9]\d{9}$/.test(mobile)) {
  throw new Error("ADMIN_MOBILE must be a valid 10-digit Indian mobile number.");
}

await mongoose.connect(process.env.MONGO_URI);
try {
  const [emailOwner, receptionists] = await Promise.all([
    User.findOne({ email }),
    User.find({ role: "receptionist" })
  ]);
  if (emailOwner && emailOwner.role !== "receptionist") {
    throw new Error("ADMIN_EMAIL is already assigned to a non-receptionist account.");
  }
  if (receptionists.length > 1) {
    throw new Error("Multiple receptionist accounts exist. Resolve them before provisioning the fixed account.");
  }
  const user = emailOwner || receptionists[0] || new User({ role: "receptionist" });
  user.name = process.env.ADMIN_NAME || "Hospital Receptionist";
  user.email = email;
  user.password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  user.mobile = mobile;
  user.role = "receptionist";
  user.status = "approved";
  user.active = true;
  user.msg91OtpRequestId = "";
  user.otpHash = "";
  user.otpExpires = undefined;
  await user.save();
  console.log("Fixed receptionist account provisioned. Credentials remain in backend/.env.");
} finally {
  await mongoose.disconnect();
}
