import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
  patientName: { type: String, required: true, trim: true },
  patientEmail: { type: String, trim: true, lowercase: true, default: "" },
  doctorName: { type: String, required: true, trim: true },
  doctorEmail: { type: String, trim: true, lowercase: true, default: "" },
  date: { type: String, required: true },
  time: { type: String, required: true },
  reason: { type: String, trim: true, maxlength: 300, default: "" },
  status: { type: String, enum: ["scheduled", "completed", "cancelled"], default: "scheduled" }
}, { timestamps: true });

export default mongoose.model("Appointment", appointmentSchema);
