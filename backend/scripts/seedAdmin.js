/**
 * Seed Admin User
 * Run this once to create a default admin account
 * Command: node scripts/seedAdmin.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const seedAdmin = async () => {
  try {
    // Connect to MongoDB
    const mongoURI =
      process.env.MONGODB_URI || "mongodb://localhost:27017/hotel_service";

    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✅ Connected to MongoDB");

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: "admin", mobileNumber: "9999999999" });

    if (existingAdmin) {
      console.log("⚠️  Admin account already exists!");
      console.log("Mobile:", existingAdmin.mobileNumber);
      console.log("Email:", existingAdmin.email);
      await mongoose.disconnection();
      return;
    }

    // Create admin user
    const admin = new User({
      name: "Admin",
      email: "admin@hotel.com",
      mobileNumber: "9999999999",
      password: await bcrypt.hash("admin123", 10),
      role: "admin",
      isVerified: true,
      isActive: true,
    });

    await admin.save();

    console.log("✅ Admin created successfully!");
    console.log("\n📝 Admin Credentials:");
    console.log("───────────────────");
    console.log("Mobile Number: 9999999999");
    console.log("Password: admin123");
    console.log("Role: Admin");
    console.log("───────────────────\n");

    await mongoose.disconnect();
    console.log("✅ Disconnected from MongoDB");
  } catch (error) {
    console.error("❌ Error seeding admin:", error.message);
    process.exit(1);
  }
};

seedAdmin();
