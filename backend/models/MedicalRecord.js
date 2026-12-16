import mongoose from "mongoose";

const medicalRecordSchema = new mongoose.Schema({
  patientName: { type: String, required: true, trim: true, maxlength: 80 },
  patientEmail: { type: String, required: true, trim: true, lowercase: true },
  doctorName: { type: String, required: true, trim: true, maxlength: 80 },
  doctorEmail: { type: String, required: true, trim: true, lowercase: true },
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
  diagnosis: { type: String, required: true, trim: true, maxlength: 500 },
  prescription: { type: String, trim: true, maxlength: 1000, default: "" },
  notes: { type: String, trim: true, maxlength: 1000, default: "" }
}, { timestamps: true });

export default mongoose.model("MedicalRecord", medicalRecordSchema);
