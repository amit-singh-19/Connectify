/**
 * @module app
 * @description Main server entry point for the Connectify chat application.
 * Sets up Express with compression, logging, and error handling.
 * Initializes Socket.IO and connects to MongoDB.
 */

const express = require("express");
const mongoose = require("mongoose");
const compression = require("compression");
const morgan = require("morgan");
const http = require("http");

const userRoute = require("./Routes/userRoute");
const errorHandler = require("./middlewares/errorHandler");
const initSocketHandlers = require("./socket/socketHandler");

// Load environment variables
require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;

/* ─────────────────────────────────────────
 * MongoDB Connection
 * Uses MONGO_URI from .env with a local fallback for development.
 * ───────────────────────────────────────── */
const mongoURI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/Chat-app";

mongoose
  .connect(mongoURI)
  .then(() => console.log(`[DB] Connected to MongoDB at ${mongoURI}`))
  .catch((err) => console.error("[DB] Connection error:", err));

/* ─────────────────────────────────────────
 * Prometheus Metrics (existing setup)
 * ───────────────────────────────────────── */
const client = require("prom-client");
client.collectDefaultMetrics();

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

/* ─────────────────────────────────────────
 * Global Middleware
 * ───────────────────────────────────────── */
app.use(compression()); // Gzip compression for all responses
app.use(morgan("dev")); // HTTP request logging (concise dev format)

/* ─────────────────────────────────────────
 * Application Routes
 * ───────────────────────────────────────── */
app.use("/", userRoute);

/* ─────────────────────────────────────────
 * Centralized Error Handler (must be LAST middleware)
 * ───────────────────────────────────────── */
app.use(errorHandler);

/* ─────────────────────────────────────────
 * HTTP Server + Socket.IO
 * ───────────────────────────────────────── */
const server = http.Server(app);
const io = require("socket.io")(server);

// Initialize all socket event handlers from the dedicated module
initSocketHandlers(io);

/* ─────────────────────────────────────────
 * Start Server
 * ───────────────────────────────────────── */
server.listen(port, function () {
  console.log(`[Server] Connectify running on port: ${port}`);
  console.log(`[Server] Environment: ${process.env.NODE_ENV || "development"}`);
});
