import { Router } from "express";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import Bill from "../models/Bill.js";
import Expense from "../models/Expense.js";
import AuditLog from "../models/AuditLog.js";
import MedicalRecord from "../models/MedicalRecord.js";
import bcrypt from "bcryptjs";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/doctors", allowRoles("patient", "receptionist"), async (_req, res) => {
  const doctors = await User.find({ role: "doctor", status: "approved", active: { $ne: false } })
    .select("name email mobile");
  res.json({ doctors });
});

router.post("/appointments", allowRoles("patient", "receptionist"), async (req, res) => {
  const { doctorEmail, date, time, reason } = req.body;
  if (!doctorEmail || !date || !time) {
    return res.status(400).json({ message: "Doctor, date and time are required." });
  }
  const doctor = await User.findOne({ role: "doctor", email: doctorEmail.toLowerCase(), status: "approved", active: { $ne: false } });
  if (!doctor) return res.status(404).json({ message: "Doctor not found or unavailable." });

  const duplicate = await Appointment.findOne({ doctorEmail: doctor.email, date, time, status: { $ne: "cancelled" } });
  if (duplicate) return res.status(409).json({ message: "This doctor already has an appointment at that time." });

  let patientName = req.user.name;
  let patientEmail = req.user.email;
  if (req.user.role === "receptionist") {
    patientName = String(req.body.patientName || "").trim();
    patientEmail = String(req.body.patientEmail || "").trim().toLowerCase();
    if (!patientName || !patientEmail) {
      return res.status(400).json({ message: "Patient name and email are required." });
    }
  }

  const appointment = await Appointment.create({
    patientName,
    patientEmail,
    doctorName: doctor.name,
    doctorEmail: doctor.email,
    date,
    time,
    reason: reason || ""
  });
  await AuditLog.create({ action: "Appointment booked", details: `${req.user.email} with ${doctor.name}`, actorEmail: req.user.email });
  res.status(201).json({ message: "Appointment booked.", appointment });
});

router.get("/appointments", async (req, res) => {
  let filter = {};
  if (req.user.role === "patient") filter = { patientEmail: req.user.email };
  if (req.user.role === "doctor") filter = { doctorEmail: req.user.email };
  const appointments = await Appointment.find(filter).sort({ date: 1, time: 1 });
  res.json({ appointments });
});

router.patch("/appointments/:id/status", allowRoles("doctor", "receptionist"), async (req, res) => {
  const { status } = req.body;
  if (!["scheduled", "completed", "cancelled"].includes(status)) {
    return res.status(400).json({ message: "Invalid appointment status." });
  }
  const filter = { _id: req.params.id };
  if (req.user.role === "doctor") filter.doctorEmail = req.user.email;
  const appointment = await Appointment.findOneAndUpdate(filter, { status }, { new: true, runValidators: true });
  if (!appointment) return res.status(404).json({ message: "Appointment not found." });
  await AuditLog.create({ action: `Appointment ${status}`, details: appointment.patientEmail, actorEmail: req.user.email });
  res.json({ message: "Appointment status updated.", appointment });
});

router.get("/bills", allowRoles("patient", "receptionist"), async (req, res) => {
  const filter = req.user.role === "patient" ? { patientEmail: req.user.email } : {};
  const bills = await Bill.find(filter).sort({ createdAt: -1 });
  res.json({ bills });
});

router.post("/bills", allowRoles("receptionist"), async (req, res) => {
  const { patientName, patientEmail, items, amount } = req.body;
  if (!patientName || !patientEmail || !items || !Number.isFinite(Number(amount))) {
    return res.status(400).json({ message: "Patient, items and amount are required." });
  }
  const bill = await Bill.create({ patientName, patientEmail: patientEmail.toLowerCase(), items, amount: Number(amount) });
  await AuditLog.create({ action: "Bill created", details: `${patientEmail}: ${amount}`, actorEmail: req.user.email });
  res.status(201).json({ message: "Bill created.", bill });
});

router.patch("/bills/:id/status", allowRoles("receptionist"), async (req, res) => {
  const { status } = req.body;
  if (!["pending", "paid", "cancelled"].includes(status)) return res.status(400).json({ message: "Invalid bill status." });
  const bill = await Bill.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
  if (!bill) return res.status(404).json({ message: "Bill not found." });
  res.json({ message: "Bill updated.", bill });
});

router.delete("/bills/:id", allowRoles("receptionist"), async (req, res) => {
  const bill = await Bill.findByIdAndDelete(req.params.id);
  if (!bill) return res.status(404).json({ message: "Bill not found." });
  await AuditLog.create({ action: "Bill deleted", details: `${bill.patientEmail}: ${bill.amount}`, actorEmail: req.user.email });
  res.json({ message: "Bill deleted.", bill });
});

router.get("/expenses", allowRoles("receptionist"), async (_req, res) => {
  const expenses = await Expense.find().sort({ createdAt: -1 });
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  res.json({ expenses, total });
});

router.post("/expenses", allowRoles("receptionist"), async (req, res) => {
  const { category, description, amount } = req.body;
  if (!category || !Number.isFinite(Number(amount))) return res.status(400).json({ message: "Category and amount are required." });
  const expense = await Expense.create({ category, description, amount: Number(amount), paidBy: req.user.email });
  await AuditLog.create({ action: "Expense added", details: `${category}: ${amount}`, actorEmail: req.user.email });
  res.status(201).json({ message: "Expense added.", expense });
});

router.get("/directory", allowRoles("receptionist"), async (_req, res) => {
  const users = await User.find({ role: { $in: ["patient", "doctor", "receptionist"] } })
    .select("name email role status active mobile createdAt").sort({ role: 1, name: 1 });
  res.json({ users });
});

router.post("/patients", allowRoles("receptionist"), async (req, res) => {
  const { name, email, mobile, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required." });
  if (String(name).trim().length < 2) return res.status(400).json({ message: "Name must contain at least 2 characters." });
  if (String(password).length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters." });
  const normalizedEmail = String(email).trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ message: "A patient account with this email already exists." });
  const patient = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    mobile: String(mobile || "").trim(),
    password: await bcrypt.hash(password, 12),
    role: "patient",
    status: "approved",
    active: true
  });
  await AuditLog.create({ action: "Patient registered", details: `${patient.name} (${patient.email})`, actorEmail: req.user.email });
  res.status(201).json({ message: "Patient account registered.", patient: { id: patient._id, name: patient.name, email: patient.email, mobile: patient.mobile, role: patient.role } });
});

router.get("/records", allowRoles("doctor", "patient", "receptionist"), async (req, res) => {
  let filter = {};
  if (req.user.role === "doctor") filter.doctorEmail = req.user.email;
  if (req.user.role === "patient") filter.patientEmail = req.user.email;
  const records = await MedicalRecord.find(filter).sort({ createdAt: -1 }).limit(500);
  res.json({ records });
});

router.post("/records", allowRoles("doctor"), async (req, res) => {
  const { patientName, patientEmail, diagnosis, prescription, notes, appointmentId } = req.body;
  if (!patientName || !patientEmail || !diagnosis) return res.status(400).json({ message: "Patient and diagnosis are required." });
  const record = await MedicalRecord.create({
    patientName: String(patientName).trim(),
    patientEmail: String(patientEmail).trim().toLowerCase(),
    doctorName: req.user.name,
    doctorEmail: req.user.email,
    appointmentId: appointmentId || null,
    diagnosis: String(diagnosis).trim(),
    prescription: String(prescription || "").trim(),
    notes: String(notes || "").trim()
  });
  await AuditLog.create({ action: "Medical record added", details: `${record.patientName}: ${record.diagnosis}`, actorEmail: req.user.email });
  res.status(201).json({ message: "Medical record saved.", record });
});

export default router;
