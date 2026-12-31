import mongoose from "mongoose";

const recordVersionSchema = new mongoose.Schema(
  {
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Record",
      required: true,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    versionNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    snapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    operation: {
      type: String,
      enum: ["CREATE", "UPDATE", "ROLLBACK"],
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    restoredFromVersion: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Prevent duplicate version numbers for the same record.
recordVersionSchema.index({ recordId: 1, versionNumber: 1 }, { unique: true });

const RecordVersion = mongoose.model("RecordVersion", recordVersionSchema);

export default RecordVersion;
