import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Authentication token required." });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: "Account no longer exists." });
    if (user.active === false) return res.status(403).json({ message: "This account is inactive." });
    if (user.status !== "approved") return res.status(403).json({ message: "Your account is awaiting approval." });
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: error.name === "TokenExpiredError" ? "Session expired. Please log in again." : "Invalid authentication token." });
  }
}

export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You are not authorized to access this resource." });
  }
  next();
};
