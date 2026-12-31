import express from "express";

import {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  getRecordVersions,
  getRecordVersionById,
  compareRecordVersions,
  rollbackRecord,
} from "../controllers/recordsController.js";
import protect from "../middlewares/authMiddleware.js";
import { validateCreateRecord } from "../validators/recordValidator.js";
import { validatePagination } from "../validators/paginationValidator.js";

const router = express.Router();

// All record routes require authentication
router.use(protect);

// Create a new record
router.post("/", validateCreateRecord, createRecord);

// Get all records belonging to the authenticated user
router.get("/", validatePagination, getRecords);

// Get a single record by ID
router.get("/:id", getRecordById);

// Update an existing record
router.patch("/:id", updateRecord);

// Soft delete an existing records
router.delete("/:id", deleteRecord);

// Get version history of a record
router.get("/:id/versions", getRecordVersions);

// Get a specific version of a record
router.get("/:id/versions/:versionId", getRecordVersionById);

// Compare two versions of a record
router.get("/:id/compare", compareRecordVersions);

// Rollback a record to a previous version
router.post("/:id/rollback/:versionId", rollbackRecord);

export default router;
