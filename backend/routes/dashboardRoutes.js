import { Router } from "express";
import { authenticate, allowRoles } from "../middleware/auth.js";
const router = Router();
router.use(authenticate);
router.get("/doctor", allowRoles("doctor"), (req, res) => res.json({ title: "Doctor Dashboard", message: `Welcome Dr. ${req.user.name}.`, features: ["View appointments", "Manage patient records", "Update availability"] }));
router.get("/receptionist", allowRoles("receptionist"), (req, res) => res.json({ title: "Receptionist Administration Dashboard", message: `Welcome ${req.user.name}. You have full receptionist and administrative access.`, features: ["Manage staff accounts", "Register patients", "Manage appointments and billing"] }));
router.get("/patient", allowRoles("patient"), (req, res) => res.json({ title: "Patient Dashboard", message: `Welcome ${req.user.name}.`, features: ["View appointments", "View prescriptions", "Manage profile"] }));
export default router;
