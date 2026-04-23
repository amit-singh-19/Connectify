/**
 * @module socket/socketHandler
 * @description Dedicated Socket.IO event handler module.
 * Manages all real-time events: connection lifecycle, messaging,
 * typing indicators, online/offline presence, and group chat rooms.
 *
 * Extracted from app.js to keep the main server file clean.
 */

const User = require("../models/userModel");
const Chat = require("../models/chatModel");

/**
 * Initialize all Socket.IO event handlers on the "/user-namespace" namespace.
 * @param {import('socket.io').Server} io - The Socket.IO server instance
 */
function initSocketHandlers(io) {
  const usp = io.of("/user-namespace");

  usp.on("connection", async function (socket) {
    const userId = socket.handshake.auth.token;
    console.log(`[Socket] User connected: ${userId}`);

    /* ─────────────────────────────────────────
     * Mark user as online and broadcast to others
     * ───────────────────────────────────────── */
    try {
      await User.findByIdAndUpdate(userId, { $set: { is_online: "1" } });
      socket.broadcast.emit("getOnlineUser", { user_id: userId });
    } catch (err) {
      console.error("[Socket] Error setting user online:", err.message);
    }

    /* ─────────────────────────────────────────
     * Handle user disconnect — mark offline
     * ───────────────────────────────────────── */
    socket.on("disconnect", async function () {
      console.log(`[Socket] User disconnected: ${userId}`);
      try {
        await User.findByIdAndUpdate(userId, { $set: { is_online: "0" } });
        socket.broadcast.emit("getOfflineUser", { user_id: userId });
      } catch (err) {
        console.error("[Socket] Error setting user offline:", err.message);
      }
    });

    /* ─────────────────────────────────────────
     * New chat message — broadcast to all other clients
     * ───────────────────────────────────────── */
    socket.on("newChat", function (data) {
      socket.broadcast.emit("loadNewChat", data);
    });

    /* ─────────────────────────────────────────
     * Load existing chat history between two users
     * ───────────────────────────────────────── */
    socket.on("existsChat", async function (data) {
      try {
        const chats = await Chat.find({
          $or: [
            { sender_id: data.sender_id, receiver_id: data.receiver_id },
            { sender_id: data.receiver_id, receiver_id: data.sender_id },
          ],
        }).sort({ createdAt: 1 });

        socket.emit("loadChats", { chats: chats });
      } catch (err) {
        console.error("[Socket] Error loading chats:", err.message);
        socket.emit("loadChats", { chats: [] });
      }
    });

    /* ─────────────────────────────────────────
     * Chat deletion — broadcast removal to others
     * ───────────────────────────────────────── */
    socket.on("chatDeleted", function (id) {
      socket.broadcast.emit("chatMessageDeleted", id);
    });

    /* ─────────────────────────────────────────
     * Chat update — broadcast edited message to others
     * ───────────────────────────────────────── */
    socket.on("chatUpdated", function (data) {
      socket.broadcast.emit("chatMessageUpdated", data);
    });

    /* ─────────────────────────────────────────
     * Typing indicators
     * Emitted when user starts/stops typing in a conversation
     * ───────────────────────────────────────── */
    socket.on("typing", function (data) {
      socket.broadcast.emit("userTyping", data);
    });

    socket.on("stopTyping", function (data) {
      socket.broadcast.emit("userStoppedTyping", data);
    });

    /* ─────────────────────────────────────────
     * Group chat — join a Socket.IO room for group messaging
     * ───────────────────────────────────────── */
    socket.on("joinGroup", function (groupId) {
      socket.join(`group_${groupId}`);
      console.log(`[Socket] User ${userId} joined group room: ${groupId}`);
    });

    socket.on("leaveGroup", function (groupId) {
      socket.leave(`group_${groupId}`);
    });

    socket.on("newGroupChat", function (data) {
      socket.to(`group_${data.group_id}`).emit("loadNewGroupChat", data);
    });

    socket.on("groupTyping", function (data) {
      socket.to(`group_${data.group_id}`).emit("userGroupTyping", data);
    });

    socket.on("stopGroupTyping", function (data) {
      socket.to(`group_${data.group_id}`).emit("userStoppedGroupTyping", data);
    });
  });
}

module.exports = initSocketHandlers;
