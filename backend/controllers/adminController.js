import { User } from "../models/User.js";
import { Job } from "../models/Job.js";
import { Application } from "../models/Application.js";
import { Message } from "../models/Message.js";
import { Conversation } from "../models/Conversation.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";

const mapMySQLCompany = (row) => ({
  _id: String(row.id),
  name: row.name,
  email: row.email,
  role: row.role,
  isVerified: !!row.is_verified,
  subscription: {
    tier: row.subscription_tier || "free",
    expiresAt: row.subscription_expires_at || null
  },
  companyName: row.company_name || null,
  companyWebsite: row.company_website || null,
  industry: row.industry || null,
  companySize: row.company_size || null,
  companyDescription: row.company_description || null,
  phone: row.phone || null,
  createdAt: row.created_at
});

// @desc    Get all companies (recruiters)
// @route   GET /api/admin/companies
// @access  Private/Admin
export const getCompanies = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query(
        "SELECT * FROM users WHERE role = 'recruiter' ORDER BY created_at DESC"
      );
      return res.status(200).json({ success: true, data: rows.map(mapMySQLCompany) });
    }
    const companies = await User.find({ role: "recruiter" }).select("-password").sort("-createdAt");
    res.status(200).json({ success: true, data: companies });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Single recruiter (company) record for admin review
// @route   GET /api/admin/companies/:id
// @access  Private/Admin
export const getCompanyById = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT * FROM users WHERE id = ? LIMIT 1", [req.params.id]);
      const row = rows[0];
      if (!row || row.role !== "recruiter") {
        return res.status(404).json({ success: false, message: "Company not found" });
      }
      const [[jobCountRow]] = await pool.query(
        "SELECT COUNT(*) AS total FROM jobs WHERE recruiter_id = ?",
        [req.params.id]
      );
      const [[featuredRow]] = await pool.query(
        "SELECT COUNT(*) AS total FROM jobs WHERE recruiter_id = ? AND is_featured = 1",
        [req.params.id]
      );
      return res.status(200).json({
        success: true,
        data: {
          ...mapMySQLCompany(row),
          jobCount: Number(jobCountRow.total || 0),
          featuredJobCount: Number(featuredRow.total || 0)
        }
      });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user || user.role !== "recruiter") {
      return res.status(404).json({ success: false, message: "Company not found" });
    }
    const jobCount = await Job.countDocuments({ recruiter: user._id });
    const featuredJobCount = await Job.countDocuments({ recruiter: user._id, isFeatured: true });
    res.status(200).json({
      success: true,
      data: { ...user.toObject(), jobCount, featuredJobCount }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify/Unverify a company
// @route   PUT /api/admin/verify/:id
// @access  Private/Admin
export const verifyCompany = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT is_verified FROM users WHERE id = ? LIMIT 1", [req.params.id]);
      if (!rows.length) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      const next = rows[0].is_verified ? 0 : 1;
      await pool.query("UPDATE users SET is_verified = ? WHERE id = ?", [next, req.params.id]);
      const [updated] = await pool.query("SELECT * FROM users WHERE id = ? LIMIT 1", [req.params.id]);
      return res.status(200).json({ success: true, data: mapMySQLCompany(updated[0]) });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.isVerified = !user.isVerified;
    await user.save();

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update company subscription
// @route   PUT /api/admin/subscription/:id
// @access  Private/Admin
export const updateSubscription = async (req, res) => {
  const { tier, expiresAt } = req.body;
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT id, subscription_tier, subscription_expires_at FROM users WHERE id = ? LIMIT 1", [req.params.id]);
      if (!rows.length) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      const nextTier = tier || rows[0].subscription_tier || "free";
      const nextExpires = expiresAt || rows[0].subscription_expires_at || null;
      await pool.query(
        "UPDATE users SET subscription_tier = ?, subscription_expires_at = ? WHERE id = ?",
        [nextTier, nextExpires, req.params.id]
      );
      const [updated] = await pool.query("SELECT * FROM users WHERE id = ? LIMIT 1", [req.params.id]);
      return res.status(200).json({ success: true, data: mapMySQLCompany(updated[0]) });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.subscription = {
      tier: tier || user.subscription.tier,
      expiresAt: expiresAt || user.subscription.expiresAt
    };

    await user.save();

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getStats = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [[u]] = await pool.query("SELECT COUNT(*) AS c FROM users");
      const [[c]] = await pool.query("SELECT COUNT(*) AS c FROM users WHERE role = 'candidate'");
      const [[r]] = await pool.query("SELECT COUNT(*) AS c FROM users WHERE role = 'recruiter'");
      const [[j]] = await pool.query("SELECT COUNT(*) AS c FROM jobs");
      const [[f]] = await pool.query("SELECT COUNT(*) AS c FROM jobs WHERE is_featured = 1");
      return res.status(200).json({
        success: true,
        data: {
          totalUsers: Number(u.c || 0),
          totalCandidates: Number(c.c || 0),
          totalRecruiters: Number(r.c || 0),
          totalJobs: Number(j.c || 0),
          featuredJobs: Number(f.c || 0)
        }
      });
    }

    const totalUsers = await User.countDocuments();
    const totalCandidates = await User.countDocuments({ role: "candidate" });
    const totalRecruiters = await User.countDocuments({ role: "recruiter" });
    const totalJobs = await Job.countDocuments();
    const featuredJobs = await Job.countDocuments({ isFeatured: true });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalCandidates,
        totalRecruiters,
        totalJobs,
        featuredJobs
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Platform-wide recent activity for admin control center
// @route   GET /api/admin/activity
// @access  Private/Admin
export const getPlatformActivity = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [recentUsers] = await pool.query(
        "SELECT id, name, email, role, is_verified, created_at, last_active_at FROM users ORDER BY created_at DESC LIMIT 12"
      );
      const [recentApplications] = await pool.query(
        `SELECT a.id, a.created_at, a.status, u.name AS candidate_name, u.email AS candidate_email,
                j.title AS job_title, j.company AS company
         FROM applications a
         JOIN users u ON u.id = a.candidate_id
         JOIN jobs j ON j.id = a.job_id
         ORDER BY a.created_at DESC
         LIMIT 12`
      );
      const [recentMessages] = await pool.query(
        `SELECT m.id, m.created_at, m.content, u.name AS sender_name, u.email AS sender_email, u.role AS sender_role
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         ORDER BY m.created_at DESC
         LIMIT 12`
      );
      const [recentConversations] = await pool.query(
        "SELECT id, participants, updated_at FROM conversations ORDER BY updated_at DESC LIMIT 8"
      );
      const [[active24h]] = await pool.query(
        "SELECT COUNT(*) AS c FROM users WHERE last_active_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) OR created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)"
      );
      const [[apps24h]] = await pool.query(
        "SELECT COUNT(*) AS c FROM applications WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)"
      );
      const [[msgs24h]] = await pool.query(
        "SELECT COUNT(*) AS c FROM messages WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)"
      );
      const [[convs24h]] = await pool.query(
        "SELECT COUNT(*) AS c FROM conversations WHERE updated_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)"
      );

      return res.status(200).json({
        success: true,
        data: {
          summary: {
            usersActive24h: Number(active24h.c || 0),
            applications24h: Number(apps24h.c || 0),
            messages24h: Number(msgs24h.c || 0),
            conversations24h: Number(convs24h.c || 0)
          },
          recentUsers: recentUsers.map((u) => ({
            _id: String(u.id),
            name: u.name,
            email: u.email,
            role: u.role,
            isVerified: !!u.is_verified,
            createdAt: u.created_at,
            lastActiveAt: u.last_active_at
          })),
          recentApplications: recentApplications.map((a) => ({
            _id: String(a.id),
            createdAt: a.created_at,
            status: a.status,
            candidate: { name: a.candidate_name, email: a.candidate_email },
            job: { title: a.job_title, company: a.company }
          })),
          recentMessages: recentMessages.map((m) => ({
            _id: String(m.id),
            createdAt: m.created_at,
            content: m.content,
            sender: { name: m.sender_name, email: m.sender_email, role: m.sender_role }
          })),
          recentConversations: recentConversations.map((c) => ({
            _id: String(c.id),
            participants: JSON.parse(c.participants || "[]"),
            updatedAt: c.updated_at
          }))
        }
      });
    }

    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [recentUsers, recentApplications, recentMessages, recentConversations, usersActive24h] = await Promise.all([
      User.find({})
        .select("name email role isVerified createdAt lastActiveAt")
        .sort("-createdAt")
        .limit(12),
      Application.find({})
        .populate("candidate", "name email role")
        .populate("job", "title company")
        .sort("-createdAt")
        .limit(12),
      Message.find({})
        .populate("sender", "name email role")
        .sort("-createdAt")
        .limit(12),
      Conversation.find({})
        .populate("participants", "name email role")
        .sort("-updatedAt")
        .limit(8),
      User.countDocuments({
        $or: [{ lastActiveAt: { $gte: last24h } }, { createdAt: { $gte: last24h } }]
      })
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          usersActive24h,
          applications24h: recentApplications.filter((a) => new Date(a.createdAt) >= last24h).length,
          messages24h: recentMessages.filter((m) => new Date(m.createdAt) >= last24h).length,
          conversations24h: recentConversations.filter((c) => new Date(c.updatedAt) >= last24h).length
        },
        recentUsers,
        recentApplications,
        recentMessages,
        recentConversations
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
