/**
 * @module models/chatModel
 * @description Mongoose schema and model for the Chat (message) collection.
 * Supports 1-to-1 messages, group messages, and file attachments.
 */

const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    /** The user who sent this message */
    sender_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    /** The user who receives this message (null for group messages) */
    receiver_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    /** Optional group reference — if set, this is a group message */
    group_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
    },
    /** The text content of the message */
    message: {
      type: String,
      required: true,
    },
    /** Optional file attachment path (relative to /public/) */
    file: {
      type: String,
      default: null,
    },
    /**
     * Type of file attachment.
     * "image" for images, "file" for other documents, null for text-only.
     */
    fileType: {
      type: String,
      enum: ["image", "file", null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/* ─────────────────────────────────────────────
 * Compound indexes for fast message retrieval.
 * The primary query pattern is: "get all messages between two users, newest first"
 * ───────────────────────────────────────────── */
chatSchema.index({ sender_id: 1, receiver_id: 1, createdAt: -1 });
chatSchema.index({ receiver_id: 1, createdAt: -1 });
chatSchema.index({ group_id: 1, createdAt: -1 });

module.exports = mongoose.model("Chat", chatSchema);
