import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import operationsRoutes from "./routes/operationsRoutes.js";

const app = express();
app.use(helmet());
const allowedOrigins = [
  process.env.CLIENT_URL || "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("CORS origin not allowed"));
  }
}));
app.use(express.json({ limit: "10kb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }), authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/operations", operationsRoutes);
app.get("/api/health", (_req, res) => res.json({ status: "ok", message: "Hospital API is running" }));
app.get("/", (_req, res) => res.json({
  status: "ok",
  message: "CarePoint API is running",
  endpoints: {
    health: "/api/health",
    frontend: process.env.CLIENT_URL || "http://localhost:5173"
  }
}));
app.use("/api", (_req, res) => res.status(404).json({
  message: "API route not found.",
  hint: "Use POST /api/auth/login or open /api/health in the browser."
}));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

const port = process.env.PORT || 5000;
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be set and contain at least 32 characters.");
  process.exit(1);
}
mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(port, () => console.log(`API running at http://localhost:${port}`)))
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
