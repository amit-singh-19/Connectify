/**
 * @module middlewares/errorHandler
 * @description Centralized Express error handling middleware.
 * Catches unhandled errors from route handlers and sends a structured JSON response.
 */

/**
 * Global error handler — mount this LAST in the Express middleware chain.
 * Logs the full error stack in development, sends a clean message to the client.
 * @param {Error} err - The error object thrown or passed via next(err)
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next - Required by Express (4 params = error handler)
 */
const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const isDev = process.env.NODE_ENV !== "production";

  // Always log the full error in the server console
  console.error(`[Error] ${req.method} ${req.url}:`, err.message);
  if (isDev) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    msg: err.message || "Internal Server Error",
    ...(isDev && { stack: err.stack }),
  });
};

module.exports = errorHandler;
