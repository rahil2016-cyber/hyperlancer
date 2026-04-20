import mysql from "mysql2/promise";

let pool;

export const isMySQLMode = () => (process.env.DB_CLIENT || "").toLowerCase() === "mysql";

export const getMySQLPool = () => {
  if (!pool) {
    throw new Error("MySQL pool is not initialized");
  }
  return pool;
};

export const disableMySQL = async () => {
  if (!pool) return;
  try {
    await pool.end();
  } catch {
    // Ignore close errors during fallback.
  } finally {
    pool = null;
  }
};

export const initMySQL = async () => {
  if (!isMySQLMode()) return null;

  pool = mysql.createPool({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "hyperlancer",
    waitForConnections: true,
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10)
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      firebase_uid VARCHAR(191) NULL UNIQUE,
      name VARCHAR(191) NOT NULL,
      email VARCHAR(191) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('candidate','recruiter','admin') NOT NULL DEFAULT 'candidate',
      is_verified TINYINT(1) NOT NULL DEFAULT 0,
      subscription_tier ENUM('free','premium','enterprise') NOT NULL DEFAULT 'free',
      subscription_expires_at DATETIME NULL,
      avatar_url VARCHAR(500) NULL,
      is_online TINYINT(1) NOT NULL DEFAULT 0,
      last_active_at DATETIME NULL,
      phone VARCHAR(64) NULL,
      company_name VARCHAR(191) NULL,
      company_website VARCHAR(500) NULL,
      industry VARCHAR(191) NULL,
      company_size VARCHAR(64) NULL,
      company_description TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS profiles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL UNIQUE,
      title VARCHAR(191) NULL,
      phone VARCHAR(64) NULL,
      current_company VARCHAR(191) NULL,
      industry VARCHAR(191) NULL,
      years_of_experience INT NULL,
      preferred_locations TEXT NULL,
      preferred_job_types TEXT NULL,
      expected_salary VARCHAR(191) NULL,
      notice_period VARCHAR(191) NULL,
      summary TEXT NULL,
      skills TEXT NULL,
      experience TEXT NULL,
      education TEXT NULL,
      projects TEXT NULL,
      languages TEXT NULL,
      location VARCHAR(191) NULL,
      resume_url VARCHAR(500) NULL,
      links TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      recruiter_id INT NOT NULL,
      title VARCHAR(191) NOT NULL,
      company VARCHAR(191) NOT NULL,
      industry VARCHAR(191) NULL,
      description TEXT NOT NULL,
      requirements TEXT NULL,
      skills TEXT NULL,
      location VARCHAR(191) NOT NULL,
      salary_min INT NULL,
      salary_max INT NULL,
      salary_currency VARCHAR(16) NOT NULL DEFAULT 'USD',
      type ENUM('Full-time','Part-time','Contract','Freelance','Internship') NOT NULL DEFAULT 'Full-time',
      status ENUM('open','closed') NOT NULL DEFAULT 'open',
      is_featured TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_jobs_recruiter FOREIGN KEY (recruiter_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS applications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      job_id INT NOT NULL,
      candidate_id INT NOT NULL,
      status ENUM('applied','shortlisted','hired','rejected','withdrawn') NOT NULL DEFAULT 'applied',
      resume_url VARCHAR(500) NULL,
      cover_letter TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_job_candidate (job_id, candidate_id),
      CONSTRAINT fk_app_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      CONSTRAINT fk_app_candidate FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      participants TEXT NOT NULL,
      last_message_id INT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      conversation_id INT NOT NULL,
      sender_id INT NOT NULL,
      content TEXT NOT NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_msg_conv FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
      CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS banner_settings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(64) NOT NULL UNIQUE,
      tagline VARCHAR(191) NOT NULL DEFAULT 'Featured roles',
      headline VARCHAR(255) NOT NULL DEFAULT 'Promote your open jobs here',
      subline VARCHAR(500) NULL,
      image_url VARCHAR(1000) NULL,
      slides_json LONGTEXT NULL,
      cta_label VARCHAR(64) NOT NULL DEFAULT 'Post',
      cta_url VARCHAR(500) NOT NULL DEFAULT '/register',
      show_cta TINYINT(1) NOT NULL DEFAULT 1,
      prefer_featured_jobs TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  try {
    await pool.query("ALTER TABLE jobs ADD COLUMN industry VARCHAR(191) NULL AFTER company");
  } catch (err) {
    if (!String(err.message || "").toLowerCase().includes("duplicate column")) {
      throw err;
    }
  }

  await pool.query(
    `INSERT INTO banner_settings (slug) VALUES ('hero') ON DUPLICATE KEY UPDATE slug = slug`
  );

  try {
    await pool.query("ALTER TABLE banner_settings ADD COLUMN image_url VARCHAR(1000) NULL");
  } catch (err) {
    // Ignore if column already exists (for existing DBs).
    if (!String(err.message || "").toLowerCase().includes("duplicate column")) {
      throw err;
    }
  }

  try {
    await pool.query("ALTER TABLE banner_settings ADD COLUMN slides_json LONGTEXT NULL");
  } catch (err) {
    if (!String(err.message || "").toLowerCase().includes("duplicate column")) {
      throw err;
    }
  }

  try {
    await pool.query(`
      ALTER TABLE applications
      MODIFY COLUMN status ENUM('applied','shortlisted','hired','rejected','withdrawn') NOT NULL DEFAULT 'applied'
    `);
  } catch (err) {
    const msg = String(err.message || "").toLowerCase();
    if (!msg.includes("duplicate") && !msg.includes("same")) {
      console.warn("applications status ENUM migration:", err.message);
    }
  }

  console.log("✅ MySQL connected and schema initialized");
  return pool;
};
