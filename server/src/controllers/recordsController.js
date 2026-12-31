import mongoose from "mongoose";

import Record from "../models/Record.js";
import RecordVersion from "../models/RecordVersion.js";
import AuditLog from "../models/AuditLog.js";

// Compare two objects and identify their differences
const compareObjects = (oldObject, newObject, parentPath = "") => {
  const added = [];
  const removed = [];
  const changed = [];

  const allKeys = new Set([
    ...Object.keys(oldObject),
    ...Object.keys(newObject),
  ]);

  for (const key of allKeys) {
    const path = parentPath ? `${parentPath}.${key}` : key;

    const oldValue = oldObject[key];
    const newValue = newObject[key];

    // Field added
    if (!(key in oldObject)) {
      added.push({
        path,
        value: newValue,
      });
      continue;
    }

    // Field removed
    if (!(key in newObject)) {
      removed.push({
        path,
        value: oldValue,
      });
      continue;
    }

    // Both values are objects: compare recursively
    if (
      oldValue !== null &&
      newValue !== null &&
      typeof oldValue === "object" &&
      typeof newValue === "object" &&
      !Array.isArray(oldValue) &&
      !Array.isArray(newValue)
    ) {
      const nested = compareObjects(oldValue, newValue, path);

      added.push(...nested.added);
      removed.push(...nested.removed);
      changed.push(...nested.changed);

      continue;
    }

    // Compare primitive values and arrays
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changed.push({
        path,
        from: oldValue,
        to: newValue,
      });
    }
  }

  return {
    added,
    removed,
    changed,
  };
};

// Create a new record
const createRecord = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { name, data } = req.body;
    const normalizedName = name.trim();

    let createdRecord;

    // 3. Start MongoDB transaction
    await session.withTransaction(async () => {
      // Create the record
      const [record] = await Record.create(
        [
          {
            ownerId: req.user._id,
            name: normalizedName,
            data,
            currentVersionNumber: 1,
          },
        ],
        { session },
      );

      // Create initial version (v1)
      await RecordVersion.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            versionNumber: 1,
            snapshot: {
              name: normalizedName,
              data,
            },
            operation: "CREATE",
            createdBy: req.user._id,
          },
        ],
        { session },
      );

      // Create audit log
      await AuditLog.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            actorId: req.user._id,
            action: "CREATE",
            fromVersionNumber: null,
            toVersionNumber: 1,
            metadata: {
              recordName: normalizedName,
            },
          },
        ],
        { session },
      );

      createdRecord = record;
    });

    // 4. Send successful response
    return res.status(201).json({
      data: createdRecord,
    });
  } catch (error) {
    console.error("Create Record Error:", error);

    return res.status(500).json({
      message: "Something went wrong while creating the record.",
    });
  } finally {
    await session.endSession();
  }
};

const getRecords = async (req, res) => {
  try {
    // 1. Get pagination values from query parameters
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10),
    );

    // 2. Calculate how many records to skip
    const skip = (page - 1) * limit;

    // 3. Fetch only this user's active records
    const records = await Record.find({
      ownerId: req.user._id,
      deletedAt: null,
    })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("name data currentVersionNumber createdAt updatedAt");

    // 4. Count total active records belonging to this user
    const totalRecords = await Record.countDocuments({
      ownerId: req.user._id,
      deletedAt: null,
    });

    // 5. Return records and pagination details
    return res.status(200).json({
      data: records,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalRecords / limit),
        totalRecords,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Records Error:", error);

    return res.status(500).json({
      message: "Something went wrong while fetching records.",
    });
  }
};

const getRecordById = async (req, res) => {
  try {
    // 1. Get record ID from URL parameters
    const { id } = req.params;

    // 2. Find the record belonging to the logged-in user
    const record = await Record.findOne({
      _id: id,
      ownerId: req.user._id,
      deletedAt: null,
    }).select("name data currentVersionNumber createdAt updatedAt");

    // 3. Check whether the record exists
    if (!record) {
      return res.status(404).json({
        message: "Record not found.",
      });
    }

    // 4. Return the record
    return res.status(200).json({
      data: record,
    });
  } catch (error) {
    // Handle invalid MongoDB ObjectId
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    console.error("Get Record Error:", error);

    return res.status(500).json({
      message: "Something went wrong while fetching the record.",
    });
  }
};

const updateRecord = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { name, data, expectedVersionNumber } = req.body;

    // 1. Validate record ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    // 2. Validate expected version number
    if (
      !Number.isSafeInteger(expectedVersionNumber) ||
      expectedVersionNumber < 1
    ) {
      return res.status(400).json({
        message: "A valid expectedVersionNumber is required.",
      });
    }

    // 3. Validate record name
    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim() || name.trim().length > 100)
    ) {
      return res.status(400).json({
        message: "Record name must be between 1 and 100 characters.",
      });
    }

    // 4. Validate record data
    if (
      data !== undefined &&
      (!data || typeof data !== "object" || Array.isArray(data))
    ) {
      return res.status(400).json({
        message: "Record data must be a valid JSON object.",
      });
    }

    if (name === undefined && data === undefined) {
      return res.status(400).json({
        message: "Provide a name or data to update.",
      });
    }

    let updatedRecord;

    // 5. Start transaction
    await session.withTransaction(async () => {
      // Find record using ownership and version checks
      const record = await Record.findOne({
        _id: id,
        ownerId: req.user._id,
        deletedAt: null,
      }).session(session);

      if (!record) {
        const error = new Error("Record not found.");
        error.statusCode = 404;
        throw error;
      }

      // Check optimistic concurrency
      if (record.currentVersionNumber !== expectedVersionNumber) {
        const error = new Error(
          "Record has changed. Please refresh and try again.",
        );
        error.statusCode = 409;
        throw error;
      }

      const previousVersion = record.currentVersionNumber;
      const newVersion = previousVersion + 1;

      // Apply changes
      if (name !== undefined) {
        record.name = name.trim();
      }

      if (data !== undefined) {
        record.data = data;
      }

      record.currentVersionNumber = newVersion;

      await record.save({ session });

      // Create immutable version snapshot
      await RecordVersion.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            versionNumber: newVersion,
            snapshot: {
              name: record.name,
              data: record.data,
            },
            operation: "UPDATE",
            createdBy: req.user._id,
          },
        ],
        { session },
      );

      // Create audit log
      await AuditLog.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            actorId: req.user._id,
            action: "UPDATE",
            fromVersionNumber: previousVersion,
            toVersionNumber: newVersion,
            metadata: {
              recordName: record.name,
            },
          },
        ],
        { session },
      );

      updatedRecord = record;
    });

    // 6. Return updated record
    return res.status(200).json({
      data: updatedRecord,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    console.error("Update Record Error:", error);

    return res.status(500).json({
      message: "Something went wrong while updating the record.",
    });
  } finally {
    await session.endSession();
  }
};

const deleteRecord = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { expectedVersionNumber } = req.body;

    // 1. Validate record ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    // 2. Validate expected version number
    if (
      !Number.isSafeInteger(expectedVersionNumber) ||
      expectedVersionNumber < 1
    ) {
      return res.status(400).json({
        message: "A valid expectedVersionNumber is required.",
      });
    }

    let deletedRecord;

    // 3. Start MongoDB transaction
    await session.withTransaction(async () => {
      // Find active record belonging to logged-in user
      const record = await Record.findOne({
        _id: id,
        ownerId: req.user._id,
        deletedAt: null,
      }).session(session);

      if (!record) {
        const error = new Error("Record not found.");
        error.statusCode = 404;
        throw error;
      }

      // 4. Check optimistic concurrency
      if (record.currentVersionNumber !== expectedVersionNumber) {
        const error = new Error(
          "Record has changed. Please refresh and try again.",
        );
        error.statusCode = 409;
        throw error;
      }

      // 5. Soft delete the record
      record.deletedAt = new Date();

      await record.save({ session });

      // 6. Create DELETE audit log
      await AuditLog.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            actorId: req.user._id,
            action: "DELETE",
            fromVersionNumber: record.currentVersionNumber,
            toVersionNumber: null,
            metadata: {
              recordName: record.name,
            },
          },
        ],
        { session },
      );

      deletedRecord = record;
    });

    // 7. Return successful response
    return res.status(200).json({
      data: {
        message: "Record deleted successfully.",
        recordId: deletedRecord._id,
        deletedAt: deletedRecord.deletedAt,
      },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    console.error("Delete Record Error:", error);

    return res.status(500).json({
      message: "Something went wrong while deleting the record.",
    });
  } finally {
    await session.endSession();
  }
};

// Get all versions of a record
const getRecordVersions = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Validate record ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    // 2. Pagination settings
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
    );

    const skip = (page - 1) * limit;

    // 3. Verify record ownership
    const record = await Record.findOne({
      _id: id,
      ownerId: req.user._id,
      deletedAt: null,
    });

    if (!record) {
      return res.status(404).json({
        message: "Record not found.",
      });
    }

    // 4. Fetch version history
    const versions = await RecordVersion.find({
      recordId: id,
      ownerId: req.user._id,
    })
      .populate("createdBy", "name")
      .sort({ versionNumber: -1 })
      .skip(skip)
      .limit(limit);

    // 5. Count total versions
    const totalVersions = await RecordVersion.countDocuments({
      recordId: id,
      ownerId: req.user._id,
    });

    // 6. Return version history
    return res.status(200).json({
      data: versions,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalVersions / limit),
        totalVersions,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Record Versions Error:", error);

    return res.status(500).json({
      message: "Something went wrong while fetching version history.",
    });
  }
};

// Get a specific version of a record
const getRecordVersionById = async (req, res) => {
  try {
    const { id, versionId } = req.params;

    // 1. Validate record ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    // 2. Validate version ID
    if (!mongoose.isValidObjectId(versionId)) {
      return res.status(400).json({
        message: "Invalid version ID.",
      });
    }

    // 3. Verify record ownership
    const record = await Record.findOne({
      _id: id,
      ownerId: req.user._id,
      deletedAt: null,
    });

    if (!record) {
      return res.status(404).json({
        message: "Record not found.",
      });
    }

    // 4. Find the requested version
    const version = await RecordVersion.findOne({
      _id: versionId,
      recordId: id,
      ownerId: req.user._id,
    }).populate("createdBy", "name");

    if (!version) {
      return res.status(404).json({
        message: "Version not found.",
      });
    }

    // 5. Return the requested version
    return res.status(200).json({
      data: version,
    });
  } catch (error) {
    console.error("Get Record Version Error:", error);

    return res.status(500).json({
      message: "Something went wrong while fetching the requested version.",
    });
  }
};

// Compare two versions of a record
const compareRecordVersions = async (req, res) => {
  try {
    const { id } = req.params;
    const { from, to } = req.query;

    // 1. Validate record ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    // 2. Validate version IDs
    if (!mongoose.isValidObjectId(from) || !mongoose.isValidObjectId(to)) {
      return res.status(400).json({
        message: "Valid from and to version IDs are required.",
      });
    }

    if (from === to) {
      return res.status(400).json({
        message: "Please select two different versions.",
      });
    }

    // 3. Verify record ownership
    const record = await Record.findOne({
      _id: id,
      ownerId: req.user._id,
      deletedAt: null,
    });

    if (!record) {
      return res.status(404).json({
        message: "Record not found.",
      });
    }

    // 4. Fetch both versions
    const versions = await RecordVersion.find({
      _id: { $in: [from, to] },
      recordId: id,
      ownerId: req.user._id,
    });

    const fromVersion = versions.find(
      (version) => version._id.toString() === from,
    );

    const toVersion = versions.find((version) => version._id.toString() === to);

    if (!fromVersion || !toVersion) {
      return res.status(404).json({
        message: "One or both versions were not found.",
      });
    }

    // 5. Compare snapshots
    const differences = compareObjects(
      fromVersion.snapshot,
      toVersion.snapshot,
    );

    // 6. Return comparison
    return res.status(200).json({
      data: differences,
    });
  } catch (error) {
    console.error("Compare Record Versions Error:", error);

    return res.status(500).json({
      message: "Something went wrong while comparing versions.",
    });
  }
};

// Rollback a record to a previous version
const rollbackRecord = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id, versionId } = req.params;
    const { expectedVersionNumber } = req.body;

    // 1. Validate record ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid record ID.",
      });
    }

    // 2. Validate target version ID
    if (!mongoose.isValidObjectId(versionId)) {
      return res.status(400).json({
        message: "Invalid version ID.",
      });
    }

    // 3. Validate expected version number
    if (
      !Number.isSafeInteger(expectedVersionNumber) ||
      expectedVersionNumber < 1
    ) {
      return res.status(400).json({
        message: "A valid expectedVersionNumber is required.",
      });
    }

    let rolledBackRecord;

    // 4. Start MongoDB transaction
    await session.withTransaction(async () => {
      // 5. Find record owned by logged-in user
      const record = await Record.findOne({
        _id: id,
        ownerId: req.user._id,
        deletedAt: null,
      }).session(session);

      if (!record) {
        const error = new Error("Record not found.");
        error.statusCode = 404;
        throw error;
      }

      // 6. Check optimistic concurrency
      if (record.currentVersionNumber !== expectedVersionNumber) {
        const error = new Error(
          "Record has changed. Please refresh and try again.",
        );
        error.statusCode = 409;
        throw error;
      }

      // 7. Find target historical version
      const targetVersion = await RecordVersion.findOne({
        _id: versionId,
        recordId: id,
        ownerId: req.user._id,
      }).session(session);

      if (!targetVersion) {
        const error = new Error("Target version not found.");
        error.statusCode = 404;
        throw error;
      }

      // 8. Restore the historical snapshot
      record.name = targetVersion.snapshot.name;
      record.data = targetVersion.snapshot.data;

      // 9. Create a NEW version number
      const previousVersionNumber = record.currentVersionNumber;
      record.currentVersionNumber += 1;

      await record.save({ session });

      // 10. Create a new immutable version
      await RecordVersion.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            versionNumber: record.currentVersionNumber,
            snapshot: {
              name: record.name,
              data: record.data,
            },
            operation: "ROLLBACK",
            createdBy: req.user._id,
            restoredFromVersion: targetVersion.versionNumber,
          },
        ],
        { session },
      );

      // 11. Create audit log
      await AuditLog.create(
        [
          {
            recordId: record._id,
            ownerId: req.user._id,
            actorId: req.user._id,
            action: "ROLLBACK",
            fromVersionNumber: previousVersionNumber,
            toVersionNumber: record.currentVersionNumber,
            metadata: {
              restoredFromVersion: targetVersion.versionNumber,
            },
          },
        ],
        { session },
      );

      rolledBackRecord = record;
    });

    // 12. Return successful response
    return res.status(200).json({
      data: rolledBackRecord,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    console.error("Rollback Record Error:", error);

    return res.status(500).json({
      message: "Something went wrong while rolling back the record.",
    });
  } finally {
    await session.endSession();
  }
};

export {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  getRecordVersions,
  getRecordVersionById,
  compareRecordVersions,
  rollbackRecord,
};
