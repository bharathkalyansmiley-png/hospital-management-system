import mongoose from "mongoose";

const settingSchema = new mongoose.Schema({
  hospitalName: { type: String, default: "CarePoint Hospital", trim: true },
  supportEmail: { type: String, default: "support@carepoint.local", trim: true },
  supportPhone: { type: String, default: "", trim: true },
  timezone: { type: String, default: "Asia/Kolkata", trim: true },
  notificationsEnabled: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model("HospitalSetting", settingSchema);
