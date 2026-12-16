import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const publicUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role, status: user.status });

function normalizeMobileToIntl(mobile) {
  let digits = String(mobile || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function normalizeMobileToLocal(mobile) {
  const digits = normalizeMobileToIntl(mobile);
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

function getMsg91Config() {
  const { MSG91_AUTH_KEY: authKey, MSG91_WIDGET_ID: widgetId } = process.env;
  if (!authKey || !widgetId) {
    throw new Error("MSG91 widget configuration is missing MSG91_AUTH_KEY or MSG91_WIDGET_ID.");
  }
  return { authKey, widgetId };
}

async function readMsg91Response(response) {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`MSG91 returned an unreadable response (${response.status}).`);
  }
  if (!response.ok || result.type !== "success") {
    console.error("MSG91 widget request rejected:", {
      status: response.status,
      code: result.code,
      message: result.message || result.error
    });
  }
  return result;
}

async function sendMsg91Otp(mobile) {
  const { authKey, widgetId } = getMsg91Config();
  const response = await fetch("https://api.msg91.com/api/v5/widget/sendOtp", {
    method: "POST",
    headers: { authkey: authKey, "Content-Type": "application/json" },
    body: JSON.stringify({ widgetId, identifier: normalizeMobileToIntl(mobile) })
  });
  const result = await readMsg91Response(response);
  if (!response.ok || result.type !== "success") {
    throw new Error(result.message || "MSG91 could not send the OTP.");
  }
  const messageRequestId = typeof result.message === "string" && /^[a-z\d_-]{12,}$/i.test(result.message.trim())
    ? result.message.trim()
    : "";
  const requestId = String(
    result.reqId ||
    result.requestId ||
    result.request_id ||
    result.data?.reqId ||
    result.data?.requestId ||
    (typeof result.data === "string" ? result.data : "") ||
    messageRequestId ||
    ""
  ).trim();
  if (!requestId) {
    console.error("MSG91 send OTP response had no request ID:", Object.keys(result));
    throw new Error("MSG91 send OTP response did not include a request ID.");
  }
  return requestId;
}

async function verifyMsg91Otp(requestId, otp) {
  const { authKey, widgetId } = getMsg91Config();
  const response = await fetch("https://api.msg91.com/api/v5/widget/verifyOtp", {
    method: "POST",
    headers: { authkey: authKey, "Content-Type": "application/json" },
    body: JSON.stringify({ widgetId, reqId: requestId, otp })
  });
  const result = await readMsg91Response(response);
  return response.ok && result.type === "success";
}

export async function login(req, res) {
  try {
    const { mobile, password, role } = req.body;
    const cleanMobile = normalizeMobileToIntl(mobile);
    if (!cleanMobile) return res.status(400).json({ message: "Mobile number is required." });
    if (!password) return res.status(400).json({ message: "Password is required." });
    const candidates = await User.find({ mobile: { $exists: true, $ne: "" } })
      .select("+password mobile role status active");
    const phoneMatches = candidates.filter(candidate =>
      normalizeMobileToLocal(candidate.mobile) === normalizeMobileToLocal(cleanMobile)
    );
    const credentialMatches = [];
    for (const candidate of phoneMatches) {
      if (await bcrypt.compare(password, candidate.password)) credentialMatches.push(candidate);
    }
    const user = credentialMatches.length === 1
      ? credentialMatches[0]
      : credentialMatches.find(candidate => candidate.role === role);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid mobile number or password." });
    }
    if (user.active === false) return res.status(403).json({ message: "This account is inactive." });
    if (user.status !== "approved") return res.status(403).json({ message: "Your account is pending administrator approval." });
    if (!user.mobile) return res.status(400).json({ message: "No mobile number is saved for this account." });
    let requestId;
    try {
      requestId = await sendMsg91Otp(user.mobile);
    } catch (error) {
      console.error("MSG91 send OTP error:", error.message);
      return res.status(503).json({ message: "MSG91 could not send the SMS OTP. Check the widget configuration and try again." });
    }
    user.msg91OtpRequestId = requestId;
    user.otpHash = "";
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();
    res.json({
      message: "A 4-digit OTP was sent by SMS.",
      requiresOtp: true,
      challengeId: user._id,
      channels: ["mobile"]
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Unable to log in." });
  }
}

export async function verifyOtp(req, res) {
  try {
    const { challengeId, otp, channel } = req.body;
    if (!challengeId || !/^\d{4}$/.test(String(otp || "")) || channel !== "mobile") {
      return res.status(400).json({ message: "Challenge ID and a 4-digit SMS OTP are required." });
    }
    const user = await User.findById(challengeId).select("+msg91OtpRequestId +otpExpires");
    if (!user || !user.msg91OtpRequestId || !user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({ message: "OTP expired. Please log in again." });
    }
    if (!user.mobile) {
      return res.status(400).json({ message: "This account does not have a mobile number." });
    }
    const verified = await verifyMsg91Otp(user.msg91OtpRequestId, String(otp));
    if (!verified) {
      return res.status(401).json({ message: "Invalid or expired OTP." });
    }
    user.msg91OtpRequestId = "";
    user.otpHash = "";
    user.otpExpires = undefined;
    await user.save();
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
    res.json({ message: "Login successful.", token, user: publicUser(user) });
  } catch (error) {
    console.error("MSG91 OTP verification error:", error.message);
    res.status(503).json({ message: "Unable to verify the SMS OTP with MSG91. Please try again." });
  }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters." });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: "New password must be different from the current password." });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    return res.json({ message: "Password changed successfully." });
  } catch {
    return res.status(500).json({ message: "Unable to change password." });
  }
}

export async function changeEmail(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "New email and current password are required." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    const normalizedEmail = email.toLowerCase();
    if (normalizedEmail !== user.email && await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    user.email = normalizedEmail;
    await user.save();
    return res.json({ message: "Admin email updated.", user: publicUser(user) });
  } catch {
    return res.status(500).json({ message: "Unable to change email." });
  }
}
