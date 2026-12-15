import express from "express";
import {
  register,
  login,
  logout,
  profile,
  setPin,
  verifyPin,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  registerValidator,
  loginValidator,
  setupPinValidator,
  pinValidator,
} from "../middlewares/validator.middleware.js";

const router = express.Router();

router.post("/register", registerValidator, register);
router.post("/login", loginValidator, login);
router.post("/logout", authMiddleware, logout);
router.get("/profile", authMiddleware, profile);
router.post("/pin", authMiddleware, setupPinValidator, setPin);
router.post("/pin/verify", authMiddleware, pinValidator, verifyPin);

export default router;
