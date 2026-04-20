import crypto from "crypto";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Profile } from "../models/Profile.js";
import { signToken } from "../config/jwt.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";

const toMySQLUserPayload = (row) => ({
  _id: String(row.id),
  name: row.name,
  email: row.email,
  role: row.role,
  isVerified: !!row.is_verified,
  avatarUrl: row.avatar_url || null,
  subscription: {
    tier: row.subscription_tier || "free",
    expiresAt: row.subscription_expires_at || null
  },
  companyName: row.company_name || null,
  companyWebsite: row.company_website || null,
  industry: row.industry || null,
  companySize: row.company_size || null,
  companyDescription: row.company_description || null,
  phone: row.phone || null
});

const toMongoUserPayload = (doc) => ({
  _id: doc._id,
  name: doc.name,
  email: doc.email,
  role: doc.role,
  isVerified: !!doc.isVerified,
  avatarUrl: doc.avatarUrl || null,
  subscription: doc.subscription || { tier: "free", expiresAt: null },
  companyName: doc.companyName || null,
  companyWebsite: doc.companyWebsite || null,
  industry: doc.industry || null,
  companySize: doc.companySize || null,
  companyDescription: doc.companyDescription || null,
  phone: doc.phone || null
});

const PORTAL_ROLES = ["candidate", "recruiter", "admin"];

const portalMismatchMessage = (expectedPortal, actualRole) => {
  if (expectedPortal === "candidate" && actualRole === "recruiter") {
    return "This account is registered as a company. Use the Company option to sign in.";
  }
  if (expectedPortal === "recruiter" && actualRole === "candidate") {
    return "This account is registered as a candidate. Use the Candidate option to sign in.";
  }
  if (expectedPortal === "admin" && actualRole !== "admin") {
    return "This login is for administrators only.";
  }
  if ((expectedPortal === "candidate" || expectedPortal === "recruiter") && actualRole === "admin") {
    return "Administrator accounts must sign in through the admin dashboard.";
  }
  return "You cannot sign in here with this account.";
};

/** expectedPortal: candidate | recruiter | admin | omitted (omitted = admin console only). */
const assertPasswordLoginPortal = (actualRole, expectedPortal) => {
  const portal = expectedPortal ? String(expectedPortal).toLowerCase().trim() : "";
  if (!portal) {
    if (actualRole !== "admin") {
      return {
        ok: false,
        message:
          "Choose Candidate or Company on the main login page. Administrators should use the admin dashboard."
      };
    }
    return { ok: true };
  }
  if (!PORTAL_ROLES.includes(portal)) {
    return { ok: false, message: "Invalid login request." };
  }
  if (actualRole !== portal) {
    return { ok: false, message: portalMismatchMessage(portal, actualRole) };
  }
  return { ok: true };
};

export const register = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const { name, email, password, role, companyName, companyWebsite, industry, phone } = req.body;
      const pool = getMySQLPool();
      const normalizedEmail = String(email || "").toLowerCase().trim();
      const [existing] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
      if (existing.length) {
        return res.status(400).json({ success: false, message: "User already exists" });
      }
      const hash = await bcrypt.hash(password, 10);
      const r = role || "candidate";
      if (r === "recruiter") {
        const cn = companyName ? String(companyName).trim() : "";
        if (!cn) {
          return res.status(400).json({ success: false, message: "Company name is required for recruiters" });
        }
      }
      const phoneVal = phone ? String(phone).trim() || null : null;
      const companyNameVal = companyName ? String(companyName).trim() || null : null;
      const companyWebsiteVal = companyWebsite ? String(companyWebsite).trim() || null : null;
      const industryVal = industry ? String(industry).trim() || null : null;
      const [insert] = await pool.query(
        "INSERT INTO users (name, email, password, role, phone, company_name, company_website, industry) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [name, normalizedEmail, hash, r, phoneVal, companyNameVal, companyWebsiteVal, industryVal]
      );
      await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [insert.insertId]);
      const [rows] = await pool.query("SELECT * FROM users WHERE id = ? LIMIT 1", [insert.insertId]);
      const userRow = rows[0];
      return res.status(201).json({
        success: true,
        token: signToken({ id: String(userRow.id) }),
        user: toMySQLUserPayload(userRow)
      });
    }

    const { name, email, password, role, companyName, companyWebsite, industry, phone } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }

    const r = role || "candidate";
    if (r === "recruiter") {
      const cn = companyName ? String(companyName).trim() : "";
      if (!cn) {
        return res.status(400).json({ success: false, message: "Company name is required for recruiters" });
      }
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      ...(phone && { phone: String(phone).trim() }),
      ...(companyName && { companyName: String(companyName).trim() }),
      ...(companyWebsite && { companyWebsite: String(companyWebsite).trim() }),
      ...(industry && { industry: String(industry).trim() })
    });

    // Create empty profile for new user
    await Profile.create({
      user: user._id
    });

    res.status(201).json({
      success: true,
      token: signToken({ id: user._id }),
      user: toMongoUserPayload(user)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const expectedPortal = req.body.expectedRole ?? req.body.roleIntent;

    if (isMySQLMode()) {
      const { email, password } = req.body;
      const pool = getMySQLPool();
      const normalizedEmail = String(email || "").toLowerCase().trim();
      const [rows] = await pool.query("SELECT * FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
      const userRow = rows[0];
      if (!userRow || !(await bcrypt.compare(password, userRow.password))) {
        return res.status(401).json({ success: false, message: "Invalid email or password" });
      }
      const portalCheck = assertPasswordLoginPortal(userRow.role, expectedPortal);
      if (!portalCheck.ok) {
        return res.status(403).json({ success: false, message: portalCheck.message });
      }
      return res.status(200).json({
        success: true,
        token: signToken({ id: String(userRow.id) }),
        user: toMySQLUserPayload(userRow)
      });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const portalCheck = assertPasswordLoginPortal(user.role, expectedPortal);
    if (!portalCheck.ok) {
      return res.status(403).json({ success: false, message: portalCheck.message });
    }

    res.status(200).json({
      success: true,
      token: signToken({ id: user._id }),
      user: toMongoUserPayload(user)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT * FROM users WHERE id = ? LIMIT 1", [req.user._id]);
      if (!rows.length) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      return res.status(200).json({
        success: true,
        user: toMySQLUserPayload(rows[0])
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.status(200).json({
      success: true,
      user: toMongoUserPayload(user)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Link Firebase account to Mongo user and return app JWT (used after Firebase sign-in)
// @route   POST /api/auth/firebase-sync
// @access  Public
export const syncFirebaseUser = async (req, res) => {
  try {
    const {
      uid,
      email,
      name,
      role: roleIntent,
      companyName,
      companyWebsite,
      industry,
      phone
    } = req.body;
    if (!uid || !email) {
      return res.status(400).json({ success: false, message: "uid and email are required" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [found] = await pool.query(
        "SELECT * FROM users WHERE firebase_uid = ? OR email = ? LIMIT 1",
        [uid, normalizedEmail]
      );
      let userRow = found[0];
      let createdUser = false;

      if (!userRow) {
        const allowedRoles = ["candidate", "recruiter"];
        const role = allowedRoles.includes(roleIntent) ? roleIntent : "candidate";
        const placeholderPassword = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
        const initialCompanyName = role === "recruiter" ? companyName || (name || normalizedEmail.split("@")[0]) : null;
        await pool.query(
          `INSERT INTO users
          (firebase_uid, name, email, password, role, company_name, company_website, industry, phone)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uid,
            name || normalizedEmail.split("@")[0],
            normalizedEmail,
            placeholderPassword,
            role,
            initialCompanyName,
            companyWebsite || null,
            industry || null,
            phone || null
          ]
        );
        const [createdRows] = await pool.query("SELECT * FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
        userRow = createdRows[0];
        await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [userRow.id]);
        createdUser = true;
      } else if (!userRow.firebase_uid) {
        await pool.query("UPDATE users SET firebase_uid = ? WHERE id = ?", [uid, userRow.id]);
        const [updatedRows] = await pool.query("SELECT * FROM users WHERE id = ? LIMIT 1", [userRow.id]);
        userRow = updatedRows[0];
      }

      const intent = String(roleIntent || "").toLowerCase().trim();
      if (!createdUser && (intent === "candidate" || intent === "recruiter") && userRow.role !== intent) {
        if (userRow.role === "admin") {
          return res.status(403).json({
            success: false,
            message: "Administrator accounts must sign in through the admin dashboard."
          });
        }
        const message =
          intent === "candidate"
            ? "This account is registered as a company. Use the Company option to sign in."
            : "This account is registered as a candidate. Use the Candidate option to sign in.";
        return res.status(403).json({ success: false, message });
      }

      const token = signToken({ id: String(userRow.id) });
      return res.status(200).json({
        success: true,
        token,
        user: toMySQLUserPayload(userRow)
      });
    }

    let user = await User.findOne({
      $or: [{ firebaseUid: uid }, { email: normalizedEmail }]
    });
    let createdUser = false;

    if (!user) {
      const allowedRoles = ["candidate", "recruiter"];
      const role = allowedRoles.includes(roleIntent) ? roleIntent : "candidate";
      const placeholderPassword = crypto.randomBytes(48).toString("hex");
      const baseDoc = {
        name: name || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        password: placeholderPassword,
        role,
        firebaseUid: uid
      };
      if (role === "recruiter") {
        baseDoc.companyName = companyName || baseDoc.name;
        if (companyWebsite) baseDoc.companyWebsite = companyWebsite.trim();
        if (industry) baseDoc.industry = industry.trim();
        if (phone) baseDoc.phone = phone.trim();
      }
      user = await User.create(baseDoc);
      await Profile.create({ user: user._id });
      createdUser = true;
    } else {
      if (!user.firebaseUid) {
        user.firebaseUid = uid;
        await user.save();
      }
    }

    const intent = String(roleIntent || "").toLowerCase().trim();
    if (!createdUser && (intent === "candidate" || intent === "recruiter") && user.role !== intent) {
      if (user.role === "admin") {
        return res.status(403).json({
          success: false,
          message: "Administrator accounts must sign in through the admin dashboard."
        });
      }
      const message =
        intent === "candidate"
          ? "This account is registered as a company. Use the Company option to sign in."
          : "This account is registered as a candidate. Use the Candidate option to sign in.";
      return res.status(403).json({ success: false, message });
    }

    const token = signToken({ id: user._id });
    return res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        subscription: user.subscription,
        companyName: user.companyName,
        companyWebsite: user.companyWebsite,
        industry: user.industry,
        companySize: user.companySize,
        companyDescription: user.companyDescription,
        phone: user.phone
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
