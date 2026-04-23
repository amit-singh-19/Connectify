/**
 * @module Routes/userRoute
 * @description Defines all Express routes for the application.
 * Encompasses authentication, dashboard, chat CRUD, profile management,
 * user search, group chat, and block/unblock functionality.
 */

const express = require("express");
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");
const session = require("express-session");

const userController = require("../controllers/userController");
const groupController = require("../controllers/groupController");
const auth = require("../middlewares/auth");

const user_route = express();

/* ─────────────────────────────────────────
 * Middleware Setup
 * ───────────────────────────────────────── */
user_route.use(bodyParser.json());
user_route.use(bodyParser.urlencoded({ extended: true }));

user_route.use(
  session({
    secret: process.env.SESSION_SECRET || "myseceretkey",
    resave: false,
    saveUninitialized: false,
  })
);

user_route.set("view engine", "ejs");
user_route.set("views", "./views");

user_route.use(express.static("public"));

/* ─────────────────────────────────────────
 * Multer Configuration (file uploads)
 * Supports profile pictures and chat file attachments.
 * Files are stored in /public/images with a timestamp prefix.
 * ───────────────────────────────────────── */
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "../public/images"));
  },
  filename: function (req, file, cb) {
    const name = Date.now() + "-" + file.originalname;
    cb(null, name);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

/* ═══════════════════════════════════════════════
 * AUTH ROUTES
 * ═══════════════════════════════════════════════ */
user_route.get("/register", auth.isLogout, userController.registerLoad);
user_route.post("/register", upload.single("image"), userController.register);
user_route.get("/", auth.isLogout, userController.loadLogin);
user_route.post("/", userController.login);
user_route.get("/logout", auth.isLogin, userController.logout);

/* ═══════════════════════════════════════════════
 * DASHBOARD
 * ═══════════════════════════════════════════════ */
user_route.get("/dashboard", auth.isLogin, userController.loadDashboard);

/* ═══════════════════════════════════════════════
 * CHAT ROUTES
 * ═══════════════════════════════════════════════ */
user_route.post("/save-chat", upload.single("chatFile"), userController.saveChat);
user_route.post("/delete-chat", userController.deleteChat);
user_route.post("/update-chat", userController.updateChat);
user_route.get("/messages", auth.isLogin, userController.getMessages);

/* ═══════════════════════════════════════════════
 * PROFILE ROUTES
 * ═══════════════════════════════════════════════ */
user_route.get("/profile", auth.isLogin, userController.loadProfile);
user_route.post("/profile", auth.isLogin, upload.single("image"), userController.updateProfile);
user_route.post("/change-password", auth.isLogin, userController.changePassword);

/* ═══════════════════════════════════════════════
 * USER SEARCH & BLOCK
 * ═══════════════════════════════════════════════ */
user_route.get("/search-users", auth.isLogin, userController.searchUsers);
user_route.post("/block-user", auth.isLogin, userController.blockUser);
user_route.post("/unblock-user", auth.isLogin, userController.unblockUser);

/* ═══════════════════════════════════════════════
 * GROUP ROUTES
 * ═══════════════════════════════════════════════ */
user_route.post("/group/create", auth.isLogin, upload.single("groupAvatar"), groupController.createGroup);
user_route.post("/group/add-member", auth.isLogin, groupController.addMember);
user_route.post("/group/remove-member", auth.isLogin, groupController.removeMember);
user_route.post("/group/delete", auth.isLogin, groupController.deleteGroup);

/* ═══════════════════════════════════════════════
 * CATCH-ALL — redirect unknown routes to home
 * ═══════════════════════════════════════════════ */
user_route.get("*", function (req, res) {
  res.redirect("/");
});

module.exports = user_route;
