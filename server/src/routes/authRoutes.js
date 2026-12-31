import express from "express";

import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "../controllers/authController.js";

import protect from "../middlewares/authMiddleware.js";

import { registerLimiter, loginLimiter } from "../middlewares/authRateLimit.js";

const router = express.Router();

// Public Routes with Rate Limiting
router.post("/register", registerLimiter, registerUser);
router.post("/login", loginLimiter, loginUser);

// Protected Routes
router.get("/me", protect, getCurrentUser);

export default router;
