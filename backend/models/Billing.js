const mongoose = require("mongoose");

const billingLineItemSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
  },
  orderNumber: String,
  description: String,
  amount: Number,
  date: Date,
});

const billingSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    roomNumber: {
      type: String,
      required: true,
    },
    checkInDate: Date,
    checkOutDate: Date,
    lineItems: [billingLineItemSchema],
    subtotal: {
      type: Number,
      default: 0,
    },
    tax: {
      type: Number,
      default: 0,
    },
    serviceCharge: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    pendingAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["active", "settled", "cancelled"],
      default: "active",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "partial", "paid"],
      default: "unpaid",
    },
    paymentHistory: [
      {
        amount: Number,
        method: {
          type: String,
          enum: ["wallet", "cash", "card"],
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        transactionId: String,
      },
    ],
    settledAt: Date,
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Billing", billingSchema);
