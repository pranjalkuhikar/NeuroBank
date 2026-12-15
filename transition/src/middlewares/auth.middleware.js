import jwt from "jsonwebtoken";
import config from "../configs/config.js";
import redis from "../utils/redis.js";

const getToken = (req) => {
  const cookieToken = req.cookies?.token;
  const authorization = req.headers.authorization;
  const headerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : null;

  return cookieToken || headerToken;
};

const verifySession = async (token) => {
  const decoded = jwt.verify(token, config.JWT_SECRET);
  const isBlacklisted = await redis.get(`blacklist:${token}`);

  if (isBlacklisted) {
    const error = new Error("Session has been revoked. Please log in again.");
    error.statusCode = 401;
    throw error;
  }

  return decoded;
};

const handleAuthError = (error, res) => {
  if (
    error.statusCode === 401 ||
    error.name === "JsonWebTokenError" ||
    error.name === "TokenExpiredError" ||
    error.name === "NotBeforeError"
  ) {
    return res.status(401).json({
      message: error.message || "Invalid or expired token",
    });
  }

  console.error("Authentication/session error:", error);
  return res.status(503).json({
    message: "Authentication service temporarily unavailable",
  });
};

export const authMiddleware = async (req, res, next) => {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    req.user = await verifySession(token);
    req.authToken = token;
    return next();
  } catch (error) {
    return handleAuthError(error, res);
  }
};

export const systemUserMiddleware = async (req, res, next) => {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = await verifySession(token);

    if (decoded.systemUser !== true) {
      return res.status(403).json({
        message: "System user access is required",
      });
    }

    req.user = decoded;
    return next();
  } catch (error) {
    return handleAuthError(error, res);
  }
};
