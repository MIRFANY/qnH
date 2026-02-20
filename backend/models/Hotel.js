const mongoose = require("mongoose");

const hotelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: String,
    },
    contact: {
      email: String,
      phone: String,
      alternatePhone: String,
    },
    founder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    logo: {
      type: String,
      default: null,
    },
    totalRooms: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    serviceCharge: {
      type: Number,
      default: 0, // in percentage
    },
    taxRate: {
      type: Number,
      default: 0, // in percentage
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    settings: {
      autoAcceptOrders: Boolean,
      deductAmountFromWallet: {
        type: Boolean,
        default: true,
      },
      minOrderValue: {
        type: Number,
        default: 0,
      },
      maxOrderValue: {
        type: Number,
        default: null,
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hotel", hotelSchema);
