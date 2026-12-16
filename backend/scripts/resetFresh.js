import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import AuditLog from "../models/AuditLog.js";
import Bill from "../models/Bill.js";
import Expense from "../models/Expense.js";
import HospitalSetting from "../models/HospitalSetting.js";
import MedicalRecord from "../models/MedicalRecord.js";

if (!process.env.MONGO_URI) {
  throw new Error("Set MONGO_URI in .env before running reset.");
}

await mongoose.connect(process.env.MONGO_URI);

const userResult = await User.deleteMany({ role: { $in: ["doctor", "receptionist", "patient"] } });
const [appointmentResult, billResult, expenseResult, medicalRecordResult, auditResult] = await Promise.all([
  Appointment.deleteMany({}),
  Bill.deleteMany({}),
  Expense.deleteMany({}),
  MedicalRecord.deleteMany({}),
  AuditLog.deleteMany({})
]);
await HospitalSetting.deleteMany({});

console.log(JSON.stringify({
  usersDeleted: userResult.deletedCount,
  appointmentsDeleted: appointmentResult.deletedCount,
  billsDeleted: billResult.deletedCount,
  expensesDeleted: expenseResult.deletedCount,
  medicalRecordsDeleted: medicalRecordResult.deletedCount,
  auditLogsDeleted: auditResult.deletedCount
}, null, 2));

await mongoose.disconnect();
