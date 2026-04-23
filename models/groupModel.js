/**
 * @module models/groupModel
 * @description Mongoose schema and model for Group conversations.
 * Supports group name, avatar, member list, and admin controls.
 */

const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema(
  {
    /** Display name of the group */
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    /** Optional group avatar image path */
    avatar: {
      type: String,
      default: null,
    },
    /** The user who created and administers the group */
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    /** Array of member user IDs (includes the admin) */
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);

/* ─────────────────────────────────────────────
 * Indexes for fast group lookups
 * ───────────────────────────────────────────── */
groupSchema.index({ members: 1 });
groupSchema.index({ admin: 1 });

module.exports = mongoose.model("Group", groupSchema);
