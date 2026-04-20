import { Profile } from "../models/Profile.js";
import { User } from "../models/User.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";

// @route   POST /api/profiles/me/avatar  (multipart field: image)
export const uploadMyAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Image file is required" });
    }
    const imageUrl = `/uploads/avatars/${req.file.filename}`;

    if (isMySQLMode()) {
      const pool = getMySQLPool();
      await pool.query("UPDATE users SET avatar_url = ? WHERE id = ?", [imageUrl, req.user._id]);
      const [users] = await pool.query("SELECT avatar_url FROM users WHERE id = ? LIMIT 1", [req.user._id]);
      return res.status(200).json({
        success: true,
        data: { avatarUrl: users[0]?.avatar_url || imageUrl }
      });
    }

    await User.findByIdAndUpdate(req.user._id, { avatarUrl: imageUrl }, { new: false });
    return res.status(200).json({ success: true, data: { avatarUrl: imageUrl } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/profiles/me/resume  (multipart field: resume)
export const uploadMyResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Resume file is required" });
    }
    const resumeUrl = `/uploads/resumes/${req.file.filename}`;

    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [existing] = await pool.query("SELECT id FROM profiles WHERE user_id = ? LIMIT 1", [req.user._id]);
      if (!existing.length) {
        await pool.query("INSERT INTO profiles (user_id, resume_url) VALUES (?, ?)", [req.user._id, resumeUrl]);
      } else {
        await pool.query("UPDATE profiles SET resume_url = ? WHERE user_id = ?", [resumeUrl, req.user._id]);
      }
      return res.status(200).json({ success: true, data: { resumeUrl, fileName: req.file.originalname || "" } });
    }

    await Profile.findOneAndUpdate(
      { user: req.user._id },
      { resumeUrl },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return res.status(200).json({ success: true, data: { resumeUrl, fileName: req.file.originalname || "" } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const parseJSONSafe = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const mapProfileRow = (profileRow, userRow = null) => ({
  _id: String(profileRow.id),
  user: userRow
    ? {
        _id: String(userRow.id),
        name: userRow.name,
        email: userRow.email,
        role: userRow.role,
        avatarUrl: userRow.avatar_url || null
      }
    : String(profileRow.user_id),
  title: profileRow.title || "",
  phone: profileRow.phone || "",
  currentCompany: profileRow.current_company || "",
  industry: profileRow.industry || "",
  yearsOfExperience: profileRow.years_of_experience,
  preferredLocations: parseJSONSafe(profileRow.preferred_locations, []),
  preferredJobTypes: parseJSONSafe(profileRow.preferred_job_types, []),
  expectedSalary: profileRow.expected_salary || "",
  noticePeriod: profileRow.notice_period || "",
  summary: profileRow.summary || "",
  skills: parseJSONSafe(profileRow.skills, []),
  experience: parseJSONSafe(profileRow.experience, []),
  education: parseJSONSafe(profileRow.education, []),
  projects: parseJSONSafe(profileRow.projects, []),
  languages: parseJSONSafe(profileRow.languages, []),
  location: profileRow.location || "",
  resumeUrl: profileRow.resume_url || "",
  links: parseJSONSafe(profileRow.links, {}),
  createdAt: profileRow.created_at,
  updatedAt: profileRow.updated_at
});

const toJSONString = (value, fallback = []) => {
  if (value == null) return JSON.stringify(fallback);
  return JSON.stringify(value);
};

export const getProfile = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [profiles] = await pool.query("SELECT * FROM profiles WHERE user_id = ? LIMIT 1", [req.params.userId]);
      if (!profiles.length) return res.status(404).json({ success: false, message: "Profile not found" });
      const [users] = await pool.query("SELECT id, name, email, role, avatar_url FROM users WHERE id = ? LIMIT 1", [req.params.userId]);
      return res.status(200).json({ success: true, data: mapProfileRow(profiles[0], users[0] || null) });
    }

    const profile = await Profile.findOne({ user: req.params.userId }).populate("user", "name email role avatarUrl");
    if (!profile) return res.status(404).json({ success: false, message: "Profile not found" });
    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const body = { ...req.body };
      delete body.user;
      const [existing] = await pool.query("SELECT id FROM profiles WHERE user_id = ? LIMIT 1", [req.user._id]);
      if (!existing.length) {
        await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [req.user._id]);
      }

      const fields = {
        title: body.title,
        phone: body.phone,
        current_company: body.currentCompany,
        industry: body.industry,
        years_of_experience: body.yearsOfExperience,
        preferred_locations: body.preferredLocations ? toJSONString(body.preferredLocations, []) : undefined,
        preferred_job_types: body.preferredJobTypes ? toJSONString(body.preferredJobTypes, []) : undefined,
        expected_salary: body.expectedSalary,
        notice_period: body.noticePeriod,
        summary: body.summary,
        skills: body.skills ? toJSONString(body.skills, []) : undefined,
        experience: body.experience ? toJSONString(body.experience, []) : undefined,
        education: body.education ? toJSONString(body.education, []) : undefined,
        projects: body.projects ? toJSONString(body.projects, []) : undefined,
        languages: body.languages ? toJSONString(body.languages, []) : undefined,
        location: body.location,
        resume_url: body.resumeUrl,
        links: body.links ? toJSONString(body.links, {}) : undefined
      };
      const updates = Object.entries(fields).filter(([, v]) => v !== undefined);
      if (updates.length) {
        const setClause = updates.map(([k]) => `${k} = ?`).join(", ");
        const values = updates.map(([, v]) => v);
        values.push(req.user._id);
        await pool.query(`UPDATE profiles SET ${setClause} WHERE user_id = ?`, values);
      }

      const [profiles] = await pool.query("SELECT * FROM profiles WHERE user_id = ? LIMIT 1", [req.user._id]);
      return res.status(200).json({ success: true, data: mapProfileRow(profiles[0]) });
    }

    const body = { ...req.body };
    delete body.user;
    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      { ...body, user: req.user._id },
      { new: true, runValidators: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyProfile = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [profiles] = await pool.query("SELECT * FROM profiles WHERE user_id = ? LIMIT 1", [req.user._id]);
      if (!profiles.length) {
        await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [req.user._id]);
      }
      const [profileRows] = await pool.query("SELECT * FROM profiles WHERE user_id = ? LIMIT 1", [req.user._id]);
      const [users] = await pool.query("SELECT id, name, email, role, avatar_url FROM users WHERE id = ? LIMIT 1", [req.user._id]);
      return res.status(200).json({ success: true, data: mapProfileRow(profileRows[0], users[0] || null) });
    }

    const profile = await Profile.findOne({ user: req.user._id }).populate("user", "name email role avatarUrl");
    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
