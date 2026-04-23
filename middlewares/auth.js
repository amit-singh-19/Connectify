/**
 * @module middlewares/auth
 * @description Authentication middleware for route protection.
 * Ensures users can only access protected routes when logged in,
 * and redirects authenticated users away from login/register pages.
 */

/**
 * Middleware: Requires the user to be logged in.
 * Redirects to login page ("/") if no active session exists.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const isLogin = async (req, res, next) => {
  try {
    if (req.session.user) {
      return next();
    }
    return res.redirect("/");
  } catch (error) {
    console.error("[Auth] isLogin check failed:", error.message);
    return res.redirect("/");
  }
};

/**
 * Middleware: Requires the user to be logged out.
 * Redirects to dashboard if an active session already exists.
 * Used on login/register pages to prevent re-authentication.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const isLogout = async (req, res, next) => {
  try {
    if (req.session.user) {
      return res.redirect("/dashboard");
    }
    return next();
  } catch (error) {
    console.error("[Auth] isLogout check failed:", error.message);
    return next();
  }
};

module.exports = {
  isLogin,
  isLogout,
};
