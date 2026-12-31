import express from "express";

import { getAuditLogs } from "../controllers/auditController.js";
import protect from "../middlewares/authMiddleware.js";
import { validatePagination } from "../validators/paginationValidator.js";

const router = express.Router();

// All audit routes require authentication
router.use(protect);

// Get audit logs of the authenticated user
router.get("/", validatePagination, getAuditLogs);

export default router;
