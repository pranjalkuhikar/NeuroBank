import express from "express";
import {
  createAccount,
  getAccount,
  getAccounts,
  user,
} from "../controllers/account.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/createAccount", authMiddleware, createAccount);
router.get("/getAccount", authMiddleware, getAccount);
router.get("/getAccounts", authMiddleware, getAccounts);
router.get("/user", authMiddleware, user);

export default router;
