/**
 * @module controllers/userController
 * @description Handles all user-related business logic:
 * authentication (register, login, logout), dashboard rendering,
 * profile management, chat CRUD, user search, and block functionality.
 */

const User = require("../models/userModel");
const Chat = require("../models/chatModel");
const bcrypt = require("bcrypt");

/* ═══════════════════════════════════════════════
 * AUTHENTICATION
 * ═══════════════════════════════════════════════ */

/**
 * Render the registration page.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const registerLoad = async (req, res) => {
  try {
    res.render("register");
  } catch (error) {
    console.error("[Controller] registerLoad:", error.message);
    res.render("register", { message: "Something went wrong." });
  }
};

/**
 * Handle new user registration.
 * Hashes the password with bcrypt, stores the user in MongoDB,
 * and renders a success message.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Basic input validation
    if (!name || !email || !password) {
      return res.render("register", { message: "All fields are required." });
    }
    if (password.length < 3) {
      return res.render("register", {
        message: "Password must be at least 3 characters.",
      });
    }

    // Check if email is already taken
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.render("register", {
        message: "This email is already registered.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = new User({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      image: req.file ? "images/" + req.file.filename : "images/default-avatar.png",
      password: passwordHash,
    });

    await user.save();

    res.render("register", {
      message: "Registration successful! Start chatting with friends and colleagues.",
    });
  } catch (error) {
    console.error("[Controller] register:", error.message);
    res.render("register", { message: "Registration failed. Please try again." });
  }
};

/**
 * Render the login page.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const loadLogin = async (req, res) => {
  try {
    res.render("login");
  } catch (error) {
    console.error("[Controller] loadLogin:", error.message);
    res.render("login", { message: "Something went wrong." });
  }
};

/**
 * Handle user login.
 * Validates credentials against the database and creates a session.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.render("login", { message: "Email and password are required." });
    }

    const userData = await User.findOne({ email: email.toLowerCase() });
    if (!userData) {
      return res.render("login", {
        message: "Oops! Incorrect email/password combination. Please try again.",
      });
    }

    const passwordMatch = await bcrypt.compare(password, userData.password);
    if (!passwordMatch) {
      return res.render("login", {
        message: "Oops! Incorrect email/password combination. Please try again.",
      });
    }

    req.session.user = userData;
    res.redirect("/dashboard");
  } catch (error) {
    console.error("[Controller] login:", error.message);
    res.render("login", { message: "Login failed. Please try again." });
  }
};

/**
 * Destroy the user session and redirect to login.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const logout = async (req, res) => {
  try {
    req.session.destroy();
    res.redirect("/");
  } catch (error) {
    console.error("[Controller] logout:", error.message);
    res.redirect("/");
  }
};

/* ═══════════════════════════════════════════════
 * DASHBOARD
 * ═══════════════════════════════════════════════ */

/**
 * Load the main chat dashboard.
 * Fetches all users except the logged-in user and renders the dashboard view.
 * Also fetches the last message for each user to show previews in the sidebar.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const loadDashboard = async (req, res) => {
  try {
    const currentUserId = req.session.user._id;

    // Fetch all other users (excluding blocked ones)
    const currentUser = await User.findById(currentUserId);
    const blockedIds = currentUser.blockedUsers || [];

    const users = await User.find({
      _id: { $nin: [currentUserId, ...blockedIds] },
    }).select("name email image is_online bio");

    // Fetch groups that this user is a member of
    const Group = require("../models/groupModel");
    const groups = await Group.find({ members: currentUserId })
      .populate("members", "name image is_online")
      .populate("admin", "name");

    res.render("dashboard", {
      user: req.session.user,
      users: users,
      groups: groups,
    });
  } catch (error) {
    console.error("[Controller] loadDashboard:", error.message);
    res.redirect("/");
  }
};

/* ═══════════════════════════════════════════════
 * CHAT CRUD
 * ═══════════════════════════════════════════════ */

/**
 * Save a new chat message to the database.
 * Supports optional file attachments (image or document).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const saveChat = async (req, res) => {
  try {
    const { sender_id, receiver_id, message, group_id } = req.body;

    if (!message && !req.file) {
      return res.status(400).send({ success: false, msg: "Message cannot be empty." });
    }

    const chatData = {
      sender_id,
      message: message || "📎 File",
    };

    // Determine if this is a group or 1-to-1 message
    if (group_id) {
      chatData.group_id = group_id;
    } else {
      chatData.receiver_id = receiver_id;
    }

    // Handle file attachments
    if (req.file) {
      chatData.file = "images/" + req.file.filename;
      const ext = req.file.originalname.split(".").pop().toLowerCase();
      const imageExts = ["jpg", "jpeg", "png", "gif", "webp", "svg"];
      chatData.fileType = imageExts.includes(ext) ? "image" : "file";
    }

    const chat = new Chat(chatData);
    const newChat = await chat.save();

    res.status(200).send({ success: true, msg: "Chat saved!", data: newChat });
  } catch (error) {
    console.error("[Controller] saveChat:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/**
 * Delete a chat message by ID.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const deleteChat = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).send({ success: false, msg: "Message ID required." });
    }

    await Chat.deleteOne({ _id: id });
    res.status(200).send({ success: true });
  } catch (error) {
    console.error("[Controller] deleteChat:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/**
 * Update (edit) an existing chat message.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const updateChat = async (req, res) => {
  try {
    const { id, message } = req.body;
    if (!id || !message) {
      return res.status(400).send({ success: false, msg: "ID and message required." });
    }

    await Chat.findByIdAndUpdate(id, { $set: { message } });
    res.status(200).send({ success: true });
  } catch (error) {
    console.error("[Controller] updateChat:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/* ═══════════════════════════════════════════════
 * MESSAGE PAGINATION (cursor-based)
 * ═══════════════════════════════════════════════ */

/**
 * Get paginated messages between two users using cursor-based pagination.
 * Uses the `lastMessageId` as a cursor — returns messages older than that ID.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const getMessages = async (req, res) => {
  try {
    const { receiverId, lastMessageId, groupId } = req.query;
    const senderId = req.session.user._id;
    const limit = 20;

    let query;
    if (groupId) {
      // Group messages
      query = { group_id: groupId };
    } else {
      // 1-to-1 messages
      query = {
        $or: [
          { sender_id: senderId, receiver_id: receiverId },
          { sender_id: receiverId, receiver_id: senderId },
        ],
      };
    }

    // Cursor: only fetch messages with _id < lastMessageId (older)
    if (lastMessageId) {
      query._id = { $lt: lastMessageId };
    }

    const messages = await Chat.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);

    // Reverse so messages appear oldest-first in the UI
    messages.reverse();

    res.status(200).send({
      success: true,
      data: messages,
      hasMore: messages.length === limit,
    });
  } catch (error) {
    console.error("[Controller] getMessages:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/* ═══════════════════════════════════════════════
 * PROFILE MANAGEMENT
 * ═══════════════════════════════════════════════ */

/**
 * Load the user profile settings page.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const loadProfile = async (req, res) => {
  try {
    const user = await User.findById(req.session.user._id);
    res.render("profile", { user });
  } catch (error) {
    console.error("[Controller] loadProfile:", error.message);
    res.redirect("/dashboard");
  }
};

/**
 * Update user profile (name, bio, and optionally avatar).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const updateProfile = async (req, res) => {
  try {
    const { name, bio } = req.body;
    const updateData = {};

    if (name) updateData.name = name.trim();
    if (typeof bio !== "undefined") updateData.bio = bio.trim();

    // Update avatar if a new file was uploaded
    if (req.file) {
      updateData.image = "images/" + req.file.filename;
    }

    await User.findByIdAndUpdate(req.session.user._id, { $set: updateData });

    // Refresh session data
    const updatedUser = await User.findById(req.session.user._id);
    req.session.user = updatedUser;

    res.render("profile", { user: updatedUser, message: "Profile updated!" });
  } catch (error) {
    console.error("[Controller] updateProfile:", error.message);
    res.redirect("/profile");
  }
};

/**
 * Change the user's password.
 * Validates the current password before allowing the change.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.session.user._id);

    if (!currentPassword || !newPassword) {
      return res.render("profile", {
        user,
        message: "Both current and new passwords are required.",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.render("profile", {
        user,
        message: "Current password is incorrect.",
      });
    }

    if (newPassword.length < 3) {
      return res.render("profile", {
        user,
        message: "New password must be at least 3 characters.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(user._id, { $set: { password: hashedPassword } });

    // Refresh session
    const updatedUser = await User.findById(user._id);
    req.session.user = updatedUser;

    res.render("profile", { user: updatedUser, message: "Password changed successfully!" });
  } catch (error) {
    console.error("[Controller] changePassword:", error.message);
    res.redirect("/profile");
  }
};

/* ═══════════════════════════════════════════════
 * USER SEARCH & DISCOVERY
 * ═══════════════════════════════════════════════ */

/**
 * Search for users by name or email.
 * Returns a JSON array of matching users (excludes the current user and blocked users).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length === 0) {
      return res.status(200).send({ success: true, data: [] });
    }

    const currentUser = await User.findById(req.session.user._id);
    const blockedIds = currentUser.blockedUsers || [];

    const users = await User.find({
      _id: { $nin: [req.session.user._id, ...blockedIds] },
      $or: [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ],
    }).select("name email image is_online");

    res.status(200).send({ success: true, data: users });
  } catch (error) {
    console.error("[Controller] searchUsers:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/* ═══════════════════════════════════════════════
 * BLOCK / UNBLOCK USER
 * ═══════════════════════════════════════════════ */

/**
 * Block a user — adds the target user's ID to the current user's blockedUsers array.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const blockUser = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).send({ success: false, msg: "User ID required." });
    }

    await User.findByIdAndUpdate(req.session.user._id, {
      $addToSet: { blockedUsers: userId },
    });

    res.status(200).send({ success: true, msg: "User blocked." });
  } catch (error) {
    console.error("[Controller] blockUser:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/**
 * Unblock a user — removes the target user's ID from blockedUsers.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const unblockUser = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).send({ success: false, msg: "User ID required." });
    }

    await User.findByIdAndUpdate(req.session.user._id, {
      $pull: { blockedUsers: userId },
    });

    res.status(200).send({ success: true, msg: "User unblocked." });
  } catch (error) {
    console.error("[Controller] unblockUser:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

module.exports = {
  registerLoad,
  register,
  loadLogin,
  login,
  logout,
  loadDashboard,
  saveChat,
  deleteChat,
  updateChat,
  getMessages,
  loadProfile,
  updateProfile,
  changePassword,
  searchUsers,
  blockUser,
  unblockUser,
};
