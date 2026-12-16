import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true },
  details: { type: String, default: "" },
  actorEmail: { type: String, default: "" }
}, { timestamps: true });

export default mongoose.model("AuditLog", auditLogSchema);
