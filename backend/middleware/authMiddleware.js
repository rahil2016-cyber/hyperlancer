import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (isMySQLMode()) {
        const pool = getMySQLPool();
        const [rows] = await pool.query(
          "SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1",
          [decoded.id]
        );
        const row = rows[0];
        req.user = row ? { _id: String(row.id), name: row.name, email: row.email, role: row.role } : null;
      } else {
        req.user = await User.findById(decoded.id).select("-password");
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: "User not found" });
      }
      return next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ success: false, message: "Not authorized, token failed" });
    }
  }

  return res.status(401).json({ success: false, message: "Not authorized, no token" });
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};
