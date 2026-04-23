/**
 * @module models/userModel
 * @description Mongoose schema and model for the User collection.
 * Stores user credentials, profile info, online status, and block list.
 */

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    /** Display name shown in chat and contact list */
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    /** Unique email used for login — indexed for fast lookups */
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    /** Relative path to the user's profile picture (stored in /public/images) */
    image: {
      type: String,
      required: true,
    },
    /** Bcrypt-hashed password */
    password: {
      type: String,
      required: true,
      minlength: 3,
      maxLength: 1024,
    },
    /** Short bio shown on the profile page */
    bio: {
      type: String,
      default: "",
      maxlength: 200,
    },
    /**
     * Online status flag.
     * "1" = online, "0" = offline.
     * Stored as string for backward compatibility with existing socket logic.
     */
    is_online: {
      type: String,
      default: "0",
    },
    /** Array of user IDs that this user has blocked */
    blockedUsers: [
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
 * Indexes for fast user lookups and search
 * ───────────────────────────────────────────── */
userSchema.index({ name: 1 });
userSchema.index({ email: 1 });

module.exports = mongoose.model("User", userSchema);
