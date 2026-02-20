const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: "",
  },
  category: {
    type: String,
    required: true, // e.g., "Beverages", "Snacks", "Meals"
  },
  price: {
    type: Number,
    required: true,
  },
  image: {
    type: String,
    default: null,
  },
  isAvailable: {
    type: Boolean,
    default: true,
  },
  isVegetarian: {
    type: Boolean,
    default: false,
  },
  preparationTime: {
    type: Number, // in minutes
    default: 30,
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  totalRatings: {
    type: Number,
    default: 0,
  },
});

const menuSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },
    items: [menuItemSchema],
    categories: [String],
    isActive: {
      type: Boolean,
      default: true,
    },
    lastUpdated: {
      by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      at: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Menu", menuSchema);
