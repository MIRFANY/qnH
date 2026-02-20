const User = require("../models/User");
const inMemoryDB = require("../utils/inMemoryDB");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

/**
 * Register new user
 */
exports.register = async (req, res) => {
  try {
    const { name, mobileNumber, email, password, role } = req.body;

    // Validate required fields
    if (!name || !mobileNumber || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    console.log(`[REGISTER] New registration attempt - Mobile: ${mobileNumber}, Role: ${role}`);

    // Check if user already exists
    const existingUser = await inMemoryDB.findOne({ mobileNumber });
    if (existingUser) {
      console.log(`[REGISTER] User already exists - Mobile: ${mobileNumber}`);
      return res.status(409).json({
        success: false,
        message: "User with this mobile number already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = await inMemoryDB.create({
      name,
      mobileNumber,
      email,
      password: hashedPassword,
      role,
      isVerified: true,
      isActive: true,
    });

    console.log(`[REGISTER] User created successfully - ID: ${newUser._id}, Mobile: ${mobileNumber}`);

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: newUser._id,
        mobileNumber: newUser.mobileNumber,
        role: newUser.role,
      },
      process.env.JWT_SECRET || "your_super_secret_jwt_key",
      { expiresIn: process.env.JWT_EXPIRE || "7d" }
    );

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: {
        userId: newUser._id,
        name: newUser.name,
        email: newUser.email,
        mobileNumber: newUser.mobileNumber,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
};

/**
 * Login user
 */
exports.login = async (req, res) => {
  try {
    const { mobileNumber, password, role } = req.body;

    // Validate required fields
    if (!mobileNumber || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Mobile number, password, and role are required",
      });
    }

    // Debug: Log login attempt
    console.log(`[LOGIN] Attempt - Mobile: ${mobileNumber}, Role: ${role}`);

    // Find user by mobile and role
    const user = await inMemoryDB.findOne({ mobileNumber, role });

    if (!user) {
      console.log(`[LOGIN] User not found - Mobile: ${mobileNumber}, Role: ${role}`);
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    console.log(`[LOGIN] User found - ${user.name}`);

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "User account is deactivated",
      });
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.password);

    console.log(`[LOGIN] Password check - Valid: ${isPasswordValid}`);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        mobileNumber: user.mobileNumber,
        role: user.role,
        hotelId: user.hotelId,
      },
      process.env.JWT_SECRET || "your_super_secret_jwt_key",
      { expiresIn: process.env.JWT_EXPIRE || "7d" }
    );

    // Update last login
    user.lastLogin = new Date();
    await inMemoryDB.save(user);

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        userId: user._id,
        name: user.name,
        email: user.email,
        mobileNumber: user.mobileNumber,
        role: user.role,
        hotelId: user.hotelId,
        roomNumber: user.roomNumber,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Login failed",
    });
  }
};

/**
 * Verify JWT token
 */
exports.verifyToken = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your_super_secret_jwt_key"
    );

    const user = await inMemoryDB.findById(decoded.userId);

    res.json({
      success: true,
      user: {
        userId: user._id,
        name: user.name,
        email: user.email,
        mobileNumber: user.mobileNumber,
        role: user.role,
        hotelId: user.hotelId,
      },
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

/**
 * Logout user
 */
exports.logout = async (req, res) => {
  try {
    res.json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Logout failed",
    });
  }
};
