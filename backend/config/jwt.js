import jwt from "jsonwebtoken";

const DEFAULT_EXPIRES_IN = "7d";

export const signToken = (payload, options = {}) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(payload, secret, {
    expiresIn: DEFAULT_EXPIRES_IN,
    ...options
  });
};

export const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.verify(token, secret);
};

