const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

/**
 * Authentication Routes
 * Base path: /api/auth
 */

// Register new user
router.post("/register", authController.register);

// Login user
router.post("/login", authController.login);

// Verify token
router.post("/verify-token", authController.verifyToken);

// Logout
router.post("/logout", authController.logout);

module.exports = router;
