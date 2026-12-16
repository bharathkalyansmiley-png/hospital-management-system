import mongoose from "mongoose";

const billSchema = new mongoose.Schema({
  patientName: { type: String, required: true, trim: true },
  patientEmail: { type: String, required: true, trim: true, lowercase: true },
  items: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["pending", "paid", "cancelled"], default: "pending" }
}, { timestamps: true });

export default mongoose.model("Bill", billSchema);
