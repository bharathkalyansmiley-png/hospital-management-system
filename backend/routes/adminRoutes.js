import { Router } from "express";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import Appointment from "../models/Appointment.js";
import HospitalSetting from "../models/HospitalSetting.js";
import bcrypt from "bcryptjs";
import { authenticate, allowRoles } from "../middleware/auth.js";
const router = Router();
router.use(authenticate, allowRoles("receptionist"));
router.get("/summary", async (_req, res) => {
  const [pending, doctors, receptionists, patients] = await Promise.all([
    User.countDocuments({ status: "pending", role: "doctor" }),
    User.countDocuments({ role: "doctor", status: "approved" }),
    User.countDocuments({ role: "receptionist", status: "approved" }),
    User.countDocuments({ role: "patient", status: "approved" })
  ]);
  res.json({ summary: { pending, doctors, receptionists, patients } });
});
router.get("/pending-users", async (_req, res) => {
  const users = await User.find({ status: "pending", role: { $in: ["doctor", "receptionist"] } }).select("name email role createdAt");
  res.json({ users });
});
router.patch("/users/:id/approve", async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "doctor", status: "pending" },
    { status: "approved" }, { new: true }
  ).select("name email role status");
  if (!user) return res.status(404).json({ message: "Pending doctor account not found." });
  await AuditLog.create({ action: "Staff account approved", details: `${user.name} (${user.email})`, actorEmail: req.user.email });
  res.json({ message: "Account approved.", user });
});

router.delete("/users/:id/decline", async (req, res) => {
  const user = await User.findOneAndDelete({
    _id: req.params.id,
    role: { $in: ["doctor", "receptionist"] },
    status: "pending"
  }).select("name email role");
  if (!user) return res.status(404).json({ message: "Pending staff account not found." });
  await AuditLog.create({
    action: "Staff account declined",
    details: `${user.name} (${user.email})`,
    actorEmail: req.user.email
  });
  res.json({ message: "Account declined and removed.", user });
});

router.get("/users", async (req, res) => {
  const search = (req.query.search || "").trim();
  const filter = search
    ? { $or: [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }] }
    : {};
  const users = await User.find(filter).select("name email role status active createdAt").sort({ createdAt: -1 }).limit(200);
  res.json({ users });
});

router.post("/users", async (req, res) => {
  const { name, email, password, mobile, role = "doctor" } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required." });
  }
  if (name.trim().length < 2) {
    return res.status(400).json({ message: "Name must be at least 2 characters." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }
  if (role !== "doctor") {
    return res.status(400).json({ message: "Only doctor accounts can be created here. The receptionist account is fixed." });
  }
  const normalizedEmail = email.toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
    role,
    status: "pending",
    active: true,
    mobile: mobile || ""
  });
  await AuditLog.create({
    action: `${role[0].toUpperCase() + role.slice(1)} account created`,
    details: `${user.name} (${user.email})`,
    actorEmail: req.user.email
  });
  res.status(201).json({
    message: "Doctor account created and awaiting approval.",
    user: { id: user._id, name: user.name, email: user.email, role: user.role, status: user.status, active: user.active }
  });
});

router.patch("/users/:id/status", async (req, res) => {
  const { active } = req.body;
  if (typeof active !== "boolean") return res.status(400).json({ message: "Active status is required." });
  const account = await User.findById(req.params.id);
  if (!account) return res.status(404).json({ message: "User not found." });
  if (account.role === "receptionist") return res.status(403).json({ message: "The fixed receptionist account cannot be managed here." });
  account.active = active;
  await account.save();
  const user = {
    id: account._id,
    name: account.name,
    email: account.email,
    role: account.role,
    status: account.status,
    active: account.active
  };
  if (!user) return res.status(404).json({ message: "User not found." });
  await AuditLog.create({ action: active ? "User activated" : "User deactivated", details: user.email, actorEmail: req.user.email });
  res.json({ message: `Account ${active ? "activated" : "deactivated"}.`, user });
});

router.get("/reports", async (_req, res) => {
  const [totalUsers, approvedUsers, pendingUsers, appointments] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: "approved" }),
    User.countDocuments({ status: "pending" }),
    Appointment.countDocuments()
  ]);
  res.json({ reports: { totalUsers, approvedUsers, pendingUsers, appointments } });
});

router.get("/activity", async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(50);
  res.json({ logs });
});

router.get("/settings", async (_req, res) => {
  const settings = await HospitalSetting.findOneAndUpdate({}, {}, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.json({ settings });
});

router.put("/settings", async (req, res) => {
  const settings = await HospitalSetting.findOneAndUpdate({}, req.body, { upsert: true, new: true, runValidators: true });
  await AuditLog.create({ action: "Hospital settings updated", actorEmail: req.user.email });
  res.json({ message: "Settings saved.", settings });
});

router.get("/notifications", async (_req, res) => {
  const pending = await User.countDocuments({ status: "pending", role: { $in: ["doctor", "receptionist"] } });
  const recent = await AuditLog.find().sort({ createdAt: -1 }).limit(10);
  const notifications = [
    ...(pending ? [{ id: "pending-staff", title: `${pending} staff account${pending === 1 ? "" : "s"} awaiting approval`, type: "warning" }] : []),
    ...recent.map(log => ({ id: log._id, title: log.action, details: log.details, type: "info", createdAt: log.createdAt }))
  ];
  res.json({ notifications });
});

router.get("/appointments", async (_req, res) => {
  const appointments = await Appointment.find().sort({ date: 1, time: 1 }).limit(200);
  res.json({ appointments });
});

router.post("/appointments", async (req, res) => {
  const appointment = await Appointment.create(req.body);
  await AuditLog.create({ action: "Appointment created", details: `${appointment.patientName} with ${appointment.doctorName}`, actorEmail: req.user.email });
  res.status(201).json({ message: "Appointment created.", appointment });
});

router.patch("/appointments/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["scheduled", "completed", "cancelled"].includes(status)) return res.status(400).json({ message: "Invalid appointment status." });
  const appointment = await Appointment.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
  if (!appointment) return res.status(404).json({ message: "Appointment not found." });
  await AuditLog.create({ action: `Appointment ${status}`, details: `${appointment.patientName} with ${appointment.doctorName}`, actorEmail: req.user.email });
  res.json({ message: "Appointment updated.", appointment });
});
export default router;
