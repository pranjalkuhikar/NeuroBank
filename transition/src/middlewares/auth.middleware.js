import jwt from "jsonwebtoken";
import config from "../configs/config.js";
import redis from "../utils/redis.js";

export const authMiddleware = async (req, res, next) => {
  const cookieToken = req.cookies?.token;
  const authorization = req.headers.authorization;
  const headerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : null;
  const token = cookieToken || headerToken;

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) {
      return res.status(401).json({ message: "Session has been revoked. Please log in again." });
    }
    req.user = decoded;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" || error.name === "NotBeforeError") {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    console.error("Authentication/session store error:", error);
    return res.status(503).json({ message: "Authentication service temporarily unavailable" });
  }
};
