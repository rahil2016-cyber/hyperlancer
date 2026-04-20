import { Job } from "../models/Job.js";
import { Application } from "../models/Application.js";
import { Profile } from "../models/Profile.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";

const mapJobRow = (r) => ({
  _id: String(r.id),
  recruiter: r.recruiter_id ? String(r.recruiter_id) : null,
  title: r.title,
  company: r.company,
  industry: r.industry || null,
  description: r.description,
  requirements: r.requirements ? JSON.parse(r.requirements) : [],
  skills: r.skills ? JSON.parse(r.skills) : [],
  location: r.location,
  salary: {
    min: r.salary_min,
    max: r.salary_max,
    currency: r.salary_currency || "INR"
  },
  type: r.type,
  status: r.status,
  isFeatured: !!r.is_featured,
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

const parseJSONSafe = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

/** Candidate profile slice for recruiters (MySQL row). Mirrors profileController mapping. */
const mapMysqlProfileForRecruiter = (p) => {
  if (!p) return null;
  return {
    title: p.title || "",
    phone: p.phone || "",
    currentCompany: p.current_company || "",
    industry: p.industry || "",
    yearsOfExperience: p.years_of_experience,
    preferredLocations: parseJSONSafe(p.preferred_locations, []),
    preferredJobTypes: parseJSONSafe(p.preferred_job_types, []),
    expectedSalary: p.expected_salary || "",
    noticePeriod: p.notice_period || "",
    summary: p.summary || "",
    skills: parseJSONSafe(p.skills, []),
    experience: parseJSONSafe(p.experience, []),
    education: parseJSONSafe(p.education, []),
    projects: parseJSONSafe(p.projects, []),
    languages: parseJSONSafe(p.languages, []),
    location: p.location || "",
    resumeUrl: p.resume_url || "",
    links: parseJSONSafe(p.links, {})
  };
};

const pickProfileForRecruiter = (doc) => {
  if (!doc) return null;
  const o = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    title: o.title || "",
    phone: o.phone || "",
    currentCompany: o.currentCompany || "",
    industry: o.industry || "",
    yearsOfExperience: o.yearsOfExperience,
    preferredLocations: o.preferredLocations || [],
    preferredJobTypes: o.preferredJobTypes || [],
    expectedSalary: o.expectedSalary || "",
    noticePeriod: o.noticePeriod || "",
    summary: o.summary || "",
    skills: o.skills || [],
    experience: o.experience || [],
    education: o.education || [],
    projects: o.projects || [],
    languages: o.languages || [],
    location: o.location || "",
    resumeUrl: o.resumeUrl || "",
    links: o.links || {}
  };
};

export const createJob = async (req, res) => {
  try {
    const body = req.body || {};
    const industry = body.industry ? String(body.industry).trim() : "";
    if (!industry) {
      return res.status(400).json({ success: false, message: "Industry is required" });
    }

    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const requirements = Array.isArray(body.requirements) ? body.requirements : [];
      const skills = Array.isArray(body.skills) ? body.skills : [];
      const salary = body.salary || {};
      const [result] = await pool.query(
        `INSERT INTO jobs
        (recruiter_id, title, company, industry, description, requirements, skills, location, salary_min, salary_max, salary_currency, type, status, is_featured)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user._id,
          body.title,
          body.company,
          industry,
          body.description,
          JSON.stringify(requirements),
          JSON.stringify(skills),
          body.location,
          salary.min ?? null,
          salary.max ?? null,
          salary.currency || "INR",
          body.type || "Full-time",
          body.status || "open",
          body.isFeatured ? 1 : 0
        ]
      );
      const [rows] = await pool.query("SELECT * FROM jobs WHERE id = ? LIMIT 1", [result.insertId]);
      return res.status(201).json({ success: true, data: mapJobRow(rows[0]) });
    }

    const job = await Job.create({
      ...req.body,
      industry,
      recruiter: req.user._id
    });
    res.status(201).json({ success: true, data: job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getJobs = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const { keyword, location, type } = req.query;
      const where = ["j.status = 'open'"];
      const params = [];

      if (keyword) {
        where.push("(j.title LIKE ? OR j.company LIKE ? OR j.description LIKE ?)");
        const like = `%${keyword}%`;
        params.push(like, like, like);
      }
      if (location) {
        where.push("j.location LIKE ?");
        params.push(`%${location}%`);
      }
      if (type) {
        where.push("j.type = ?");
        params.push(type);
      }

      const sql = `
        SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
        FROM jobs j
        LEFT JOIN users u ON u.id = j.recruiter_id
        WHERE ${where.join(" AND ")}
        ORDER BY j.created_at DESC
      `;
      const [rows] = await pool.query(sql, params);
      const jobs = rows.map((r) => ({
        ...mapJobRow(r),
        recruiter: r.recruiter_id
          ? { _id: String(r.recruiter_id), name: r.recruiter_name, email: r.recruiter_email, avatarUrl: r.recruiter_avatar }
          : null
      }));
      return res.status(200).json({ success: true, count: jobs.length, data: jobs });
    }

    const { keyword, location, type } = req.query;
    const query = { status: "open" };

    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: "i" } },
        { company: { $regex: keyword, $options: "i" } },
        { description: { $regex: keyword, $options: "i" } }
      ];
    }
    if (location) query.location = { $regex: location, $options: "i" };
    if (type) query.type = type;

    const jobs = await Job.find(query).populate("recruiter", "name email avatarUrl").sort("-createdAt");
    res.status(200).json({ success: true, count: jobs.length, data: jobs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getJob = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query(
        `SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
         FROM jobs j
         LEFT JOIN users u ON u.id = j.recruiter_id
         WHERE j.id = ? LIMIT 1`,
        [req.params.id]
      );
      if (!rows.length) return res.status(404).json({ success: false, message: "Job not found" });
      const r = rows[0];
      return res.status(200).json({
        success: true,
        data: {
          ...mapJobRow(r),
          recruiter: r.recruiter_id
            ? { _id: String(r.recruiter_id), name: r.recruiter_name, email: r.recruiter_email, avatarUrl: r.recruiter_avatar }
            : null
        }
      });
    }

    const job = await Job.findById(req.params.id).populate("recruiter", "name email avatarUrl");
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });
    res.status(200).json({ success: true, data: job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const applyJob = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const { resumeUrl, coverLetter } = req.body;
      try {
        const [result] = await pool.query(
          "INSERT INTO applications (job_id, candidate_id, resume_url, cover_letter) VALUES (?, ?, ?, ?)",
          [req.params.id, req.user._id, resumeUrl || null, coverLetter || null]
        );
        const [rows] = await pool.query("SELECT * FROM applications WHERE id = ? LIMIT 1", [result.insertId]);
        return res.status(201).json({
          success: true,
          data: {
            _id: String(rows[0].id),
            job: String(rows[0].job_id),
            candidate: String(rows[0].candidate_id),
            status: rows[0].status,
            resumeUrl: rows[0].resume_url,
            coverLetter: rows[0].cover_letter,
            createdAt: rows[0].created_at
          }
        });
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ success: false, message: "You have already applied for this job" });
        }
        throw error;
      }
    }

    const { resumeUrl, coverLetter } = req.body;
    const application = await Application.create({
      job: req.params.id,
      candidate: req.user._id,
      resumeUrl,
      coverLetter
    });
    res.status(201).json({ success: true, data: application });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "You have already applied for this job" });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getApplicants = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [jobs] = await pool.query("SELECT recruiter_id FROM jobs WHERE id = ? LIMIT 1", [req.params.id]);
      if (!jobs.length) return res.status(404).json({ success: false, message: "Job not found" });
      if (String(jobs[0].recruiter_id) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: "Not authorized" });
      }
      const [rows] = await pool.query(
        `SELECT a.*, u.name AS candidate_name, u.email AS candidate_email, u.avatar_url AS candidate_avatar, u.phone AS candidate_phone
         FROM applications a
         JOIN users u ON u.id = a.candidate_id
         WHERE a.job_id = ?
         ORDER BY a.created_at DESC`,
        [req.params.id]
      );
      const candidateIds = rows.map((r) => r.candidate_id);
      let profileByUserId = {};
      if (candidateIds.length) {
        const placeholders = candidateIds.map(() => "?").join(",");
        const [prows] = await pool.query(`SELECT * FROM profiles WHERE user_id IN (${placeholders})`, candidateIds);
        profileByUserId = Object.fromEntries(prows.map((p) => [String(p.user_id), p]));
      }
      return res.status(200).json({
        success: true,
        data: rows.map((r) => {
          const profRow = profileByUserId[String(r.candidate_id)];
          const profile = mapMysqlProfileForRecruiter(profRow);
          const resumeFromProfile = profile?.resumeUrl || "";
          return {
            _id: String(r.id),
            job: String(r.job_id),
            status: r.status,
            resumeUrl: r.resume_url,
            coverLetter: r.cover_letter,
            createdAt: r.created_at,
            resumeUrlEffective: r.resume_url || resumeFromProfile || null,
            candidate: {
              _id: String(r.candidate_id),
              name: r.candidate_name,
              email: r.candidate_email,
              avatarUrl: r.candidate_avatar,
              phone: r.candidate_phone || profile?.phone || ""
            },
            profile
          };
        })
      });
    }

    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    if (job.recruiter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const applicants = await Application.find({ job: req.params.id })
      .populate("candidate", "name email avatarUrl phone")
      .sort("-createdAt")
      .lean();

    const userIds = applicants.map((a) => a.candidate._id);
    const profiles = await Profile.find({ user: { $in: userIds } }).lean();
    const profileByUser = Object.fromEntries(profiles.map((p) => [p.user.toString(), p]));

    const data = applicants.map((app) => {
      const prof = profileByUser[app.candidate._id.toString()];
      const profile = pickProfileForRecruiter(prof);
      const resumeFromProfile = profile?.resumeUrl || "";
      return {
        _id: app._id,
        job: app.job,
        status: app.status,
        resumeUrl: app.resumeUrl,
        coverLetter: app.coverLetter,
        createdAt: app.createdAt,
        resumeUrlEffective: app.resumeUrl || resumeFromProfile || null,
        candidate: {
          _id: app.candidate._id,
          name: app.candidate.name,
          email: app.candidate.email,
          avatarUrl: app.candidate.avatarUrl,
          phone: app.candidate.phone || profile?.phone || ""
        },
        profile
      };
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const APPLICATION_STATUSES = ["applied", "shortlisted", "hired", "rejected", "withdrawn"];

/** Candidate: current application status for a job (for Job detail & “my application” UI). */
export const getMyApplicationForJob = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query(
        "SELECT id, status, created_at FROM applications WHERE job_id = ? AND candidate_id = ? LIMIT 1",
        [req.params.id, req.user._id]
      );
      if (!rows.length) return res.status(404).json({ success: false, message: "No application found" });
      const r = rows[0];
      return res.status(200).json({
        success: true,
        data: {
          _id: String(r.id),
          status: r.status,
          createdAt: r.created_at
        }
      });
    }

    const app = await Application.findOne({ job: req.params.id, candidate: req.user._id }).lean();
    if (!app) return res.status(404).json({ success: false, message: "No application found" });
    return res.status(200).json({
      success: true,
      data: {
        _id: app._id,
        status: app.status,
        createdAt: app.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [apps] = await pool.query("SELECT * FROM applications WHERE id = ? LIMIT 1", [req.params.id]);
      if (!apps.length) return res.status(404).json({ success: false, message: "Application not found" });
      const app = apps[0];
      const [jobs] = await pool.query("SELECT recruiter_id FROM jobs WHERE id = ? LIMIT 1", [app.job_id]);
      if (!jobs.length || String(jobs[0].recruiter_id) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: "Not authorized" });
      }
      await pool.query("UPDATE applications SET status = ? WHERE id = ?", [status, req.params.id]);
      const [updated] = await pool.query("SELECT * FROM applications WHERE id = ? LIMIT 1", [req.params.id]);
      return res.status(200).json({
        success: true,
        data: {
          _id: String(updated[0].id),
          job: String(updated[0].job_id),
          candidate: String(updated[0].candidate_id),
          status: updated[0].status,
          resumeUrl: updated[0].resume_url,
          coverLetter: updated[0].cover_letter
        }
      });
    }

    const application = await Application.findById(req.params.id).populate("job");
    
    if (!application) return res.status(404).json({ success: false, message: "Application not found" });

    if (application.job.recruiter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    application.status = status;
    await application.save();

    res.status(200).json({ success: true, data: application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getRecruiterJobs = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query(
        `SELECT j.*,
          (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
         FROM jobs j
         WHERE j.recruiter_id = ?
         ORDER BY j.created_at DESC`,
        [req.user._id]
      );
      return res.status(200).json({
        success: true,
        data: rows.map((r) => ({
          ...mapJobRow(r),
          applicantCount: Number(r.applicant_count || 0)
        }))
      });
    }

    const jobs = await Job.find({ recruiter: req.user._id }).sort("-createdAt").lean();
    const jobIds = jobs.map((j) => j._id);
    const counts = await Application.aggregate([
      { $match: { job: { $in: jobIds } } },
      { $group: { _id: "$job", count: { $sum: 1 } } }
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));
    const data = jobs.map((j) => ({
      ...j,
      applicantCount: countMap[j._id.toString()] || 0
    }));
    res.status(200).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSuggestedJobs = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [profiles] = await pool.query("SELECT * FROM profiles WHERE user_id = ? LIMIT 1", [req.user._id]);
      if (!profiles.length) {
        const [rows] = await pool.query(
          `SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
           FROM jobs j LEFT JOIN users u ON u.id = j.recruiter_id
           WHERE j.status = 'open' ORDER BY j.created_at DESC LIMIT 8`
        );
        return res.status(200).json({
          success: true,
          data: rows.map((r) => ({
            ...mapJobRow(r),
            recruiter: r.recruiter_id
              ? { _id: String(r.recruiter_id), name: r.recruiter_name, email: r.recruiter_email, avatarUrl: r.recruiter_avatar }
              : null
          }))
        });
      }

      const p = profiles[0];
      const title = p.title || "";
      const industry = p.industry || "";
      const location = p.location || "";
      const preferredLocations = p.preferred_locations ? JSON.parse(p.preferred_locations) : [];
      const skills = p.skills ? JSON.parse(p.skills) : [];

      const where = ["j.status = 'open'"];
      const params = [];
      const ors = [];
      if (title) {
        ors.push("j.title LIKE ?");
        params.push(`%${title}%`);
        ors.push("j.description LIKE ?");
        params.push(`%${title}%`);
      }
      if (industry) {
        ors.push("j.description LIKE ?");
        params.push(`%${industry}%`);
      }
      if (location) {
        ors.push("j.location LIKE ?");
        params.push(`%${location}%`);
      }
      for (const loc of preferredLocations.slice(0, 4)) {
        ors.push("j.location LIKE ?");
        params.push(`%${loc}%`);
      }
      for (const skill of skills.slice(0, 8)) {
        ors.push("j.skills LIKE ?");
        params.push(`%${skill}%`);
      }
      if (ors.length) where.push(`(${ors.join(" OR ")})`);

      const [rows] = await pool.query(
        `SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
         FROM jobs j LEFT JOIN users u ON u.id = j.recruiter_id
         WHERE ${where.join(" AND ")}
         ORDER BY j.created_at DESC LIMIT 12`,
        params
      );

      const list = rows.length
        ? rows
        : (
            await pool.query(
              `SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
               FROM jobs j LEFT JOIN users u ON u.id = j.recruiter_id
               WHERE j.status = 'open' ORDER BY j.created_at DESC LIMIT 8`
            )
          )[0];

      return res.status(200).json({
        success: true,
        data: list.map((r) => ({
          ...mapJobRow(r),
          recruiter: r.recruiter_id
            ? { _id: String(r.recruiter_id), name: r.recruiter_name, email: r.recruiter_email, avatarUrl: r.recruiter_avatar }
            : null
        }))
      });
    }

    const profile = await Profile.findOne({ user: req.user._id });
    if (!profile) {
      const jobs = await Job.find({ status: "open" }).sort("-createdAt").limit(8);
      return res.status(200).json({ success: true, data: jobs });
    }

    const skills = (profile.skills || []).filter(Boolean);
    const title = profile.title || "";
    const summary = profile.summary || "";
    const industry = profile.industry || "";
    const locations = [
      profile.location,
      ...(profile.preferredLocations || [])
    ].filter(Boolean);

    const textHints = [title, summary, industry]
      .join(" ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 12);

    const orClauses = [];
    if (title.trim()) {
      orClauses.push({ title: { $regex: title.trim().slice(0, 80), $options: "i" } });
      orClauses.push({ description: { $regex: title.trim().slice(0, 80), $options: "i" } });
    }
    if (skills.length) {
      orClauses.push({ skills: { $in: skills } });
    }
    for (const word of textHints) {
      orClauses.push({ description: { $regex: word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } });
    }
    for (const loc of locations) {
      orClauses.push({ location: { $regex: loc.slice(0, 60), $options: "i" } });
    }

    const query =
      orClauses.length > 0
        ? { status: "open", $or: orClauses }
        : { status: "open" };

    let jobs = await Job.find(query)
      .populate("recruiter", "name email avatarUrl")
      .limit(12)
      .sort("-createdAt");

    if (!jobs.length) {
      jobs = await Job.find({ status: "open" }).sort("-createdAt").limit(8);
    }

    res.status(200).json({ success: true, data: jobs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * One open role per company, companies ordered by number of active listings (then recency).
 */
export const getTopCompanyJobs = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [companies] = await pool.query(
        `SELECT company FROM jobs WHERE status = 'open' GROUP BY company ORDER BY COUNT(*) DESC, MAX(created_at) DESC LIMIT 12`
      );
      const results = [];
      for (const row of companies) {
        const company = row.company;
        const [jobRows] = await pool.query(
          `SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
           FROM jobs j LEFT JOIN users u ON u.id = j.recruiter_id
           WHERE j.status = 'open' AND j.company = ?
           ORDER BY j.is_featured DESC, j.created_at DESC LIMIT 1`,
          [company]
        );
        const r = jobRows[0];
        if (r) {
          results.push({
            ...mapJobRow(r),
            recruiter: r.recruiter_id
              ? {
                  _id: String(r.recruiter_id),
                  name: r.recruiter_name,
                  email: r.recruiter_email,
                  avatarUrl: r.recruiter_avatar
                }
              : null
          });
        }
      }
      return res.status(200).json({ success: true, data: results });
    }

    const agg = await Job.aggregate([
      { $match: { status: "open" } },
      { $group: { _id: "$company", n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 12 }
    ]);

    const out = [];
    for (const g of agg) {
      if (!g._id) continue;
      const job = await Job.findOne({ status: "open", company: g._id })
        .sort({ isFeatured: -1, createdAt: -1 })
        .populate("recruiter", "name email avatarUrl");
      if (job) out.push(job);
    }

    return res.status(200).json({ success: true, data: out });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFeaturedJobs = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query(
        `SELECT j.*, u.name AS recruiter_name, u.email AS recruiter_email, u.avatar_url AS recruiter_avatar
         FROM jobs j LEFT JOIN users u ON u.id = j.recruiter_id
         WHERE j.is_featured = 1 AND j.status = 'open'
         ORDER BY j.created_at DESC LIMIT 5`
      );
      return res.status(200).json({
        success: true,
        data: rows.map((r) => ({
          ...mapJobRow(r),
          recruiter: r.recruiter_id
            ? { _id: String(r.recruiter_id), name: r.recruiter_name, email: r.recruiter_email, avatarUrl: r.recruiter_avatar }
            : null
        }))
      });
    }

    const jobs = await Job.find({ isFeatured: true, status: "open" })
      .populate("recruiter", "name email avatarUrl")
      .limit(5);
    res.status(200).json({ success: true, data: jobs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
