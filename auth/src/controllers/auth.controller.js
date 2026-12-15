import User from "../models/auth.model.js";
import config from "../configs/config.js";
import redis from "../utils/redis.js";
import generateToken from "../utils/generateToken.js";
import { publishToQueue } from "../broker/rabbit.js";
import { parseExpToMs, parseExpToSec } from "../utils/parse.js";

const sanitizeUser = (userDoc) => {
  const {
    password: _pw,
    transactionPin: _pin,
    systemUser: _sys,
    ...userSafe
  } = userDoc.toObject();
  return {
    ...userSafe,
    hasPin: Boolean(userSafe.hasPin),
  };
};

export const register = async (req, res) => {
  try {
    const { fullName = {}, email, password } = req.body;
    const { firstName, lastName } = fullName;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: "Required data missing" });
    }

    const isAlreadyExists = await User.findOne({ email });

    if (isAlreadyExists) {
      return res.status(409).json({ message: "Email already exists" });
    }

    const user = await User.create({
      fullName: { firstName, lastName },
      email,
      password,
      role: "user",
      isVerifyEmail: false,
      systemUser: false,
      hasPin: false,
    });

    await publishToQueue("user_created", {
      email: user.email,
      firstName: user.fullName.firstName,
      lastName: user.fullName.lastName,
    });

    return res.status(201).json({
      message: "User created",
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Required data missing" });
    }

    const user = await User.findOne({ email }).select("+password +systemUser");
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user);

    res.cookie("token", token, {
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: parseExpToMs(config.JWT_EXPIRE),
    });

    return res
      .status(200)
      .json({ message: "Login Successful", user: sanitizeUser(user), token });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const logout = async (req, res) => {
  try {
    const cookieToken = req.cookies?.token;
    const headerToken = req.headers.authorization?.split(" ")[1];
    const token = cookieToken || headerToken;
    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const expiresInSeconds = Math.max(parseExpToSec(config.JWT_EXPIRE), 1);
    await redis.set(`blacklist:${token}`, "true", {
      ex: expiresInSeconds,
    });
    res.clearCookie("token", {
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });

    return res.status(200).json({ message: "User is Logout" });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const profile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("+systemUser");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const { password: _pw, transactionPin: _pin, ...userData } = user.toObject();
    return res.status(200).json({
      message: "User Profile",
      user: { ...userData, hasPin: Boolean(userData.hasPin) },
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const setPin = async (req, res) => {
  try {
    const pin = String(req.body.pin ?? "").trim();
    const currentPin = req.body.currentPin ? String(req.body.currentPin).trim() : "";

    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({ message: "Transaction PIN must be exactly 4 digits" });
    }

    const user = await User.findById(req.user.id).select("+transactionPin +systemUser");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.hasPin && user.transactionPin) {
      if (!currentPin) {
        return res.status(400).json({
          code: "CURRENT_PIN_REQUIRED",
          message: "Current 4-digit PIN is required to change your PIN",
        });
      }
      const matchesCurrent = await user.matchPin(currentPin);
      if (!matchesCurrent) {
        return res.status(401).json({
          code: "INVALID_PIN",
          message: "Current 4-digit PIN is incorrect",
        });
      }
    }

    user.transactionPin = pin;
    user.hasPin = true;
    await user.save();

    return res.status(200).json({
      message: "Transaction PIN saved successfully",
      hasPin: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const verifyPin = async (req, res) => {
  try {
    const pin = String(req.body.pin ?? "").trim();
    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({
        code: "INVALID_PIN_FORMAT",
        message: "Transaction PIN must be exactly 4 digits",
      });
    }

    const user = await User.findById(req.user.id).select("+transactionPin");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.hasPin || !user.transactionPin) {
      return res.status(403).json({
        code: "PIN_NOT_SET",
        message: "Please set your 4-digit transaction PIN before making a transfer",
      });
    }

    const isMatch = await user.matchPin(pin);
    if (!isMatch) {
      return res.status(401).json({
        code: "INVALID_PIN",
        message: "Incorrect 4-digit PIN",
      });
    }

    return res.status(200).json({
      valid: true,
      message: "PIN verified",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
