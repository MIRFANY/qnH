const express = require("express");
const router = express.Router();
let orderCounter = 0;

/**
 * Guest Routes
 * Base path: /api/guest
 */

// Get in-memory DB for orders and menus
function getInMemoryDB(req) {
  return req.app.get("inMemoryDB");
}

// Browse hotel menu (with or without hotelId)
router.get("/menu/:hotelId?", (req, res) => {
  const db = getInMemoryDB(req);
  const hotelId = req.params.hotelId || "default_hotel";
  const menuItems = db.getMenuByHotel(hotelId);
  res.json(menuItems.length > 0 ? menuItems : [
    { id: 1, name: 'Water Bottle', category: 'Beverages', price: 50 },
    { id: 2, name: 'Coffee', category: 'Beverages', price: 100 },
    { id: 3, name: 'Burger', category: 'Meals', price: 200 },
    { id: 4, name: 'Pizza', category: 'Meals', price: 300 },
    { id: 5, name: 'Samosa', category: 'Snacks', price: 40 },
    { id: 6, name: 'Biryani', category: 'Meals', price: 250 },
  ]);
});

// Also add route without parameters
router.get("/menu", (req, res) => {
  const db = getInMemoryDB(req);
  const menuItems = db.getMenuByHotel("default_hotel");
  res.json(menuItems.length > 0 ? menuItems : [
    { id: 1, name: 'Water Bottle', category: 'Beverages', price: 50 },
    { id: 2, name: 'Coffee', category: 'Beverages', price: 100 },
    { id: 3, name: 'Burger', category: 'Meals', price: 200 },
    { id: 4, name: 'Pizza', category: 'Meals', price: 300 },
    { id: 5, name: 'Samosa', category: 'Snacks', price: 40 },
    { id: 6, name: 'Biryani', category: 'Meals', price: 250 },
  ]);
});

// Get guest orders
router.get("/orders", (req, res) => {
  const db = getInMemoryDB(req);
  const guestId = req.headers["x-guest-id"];
  const orders = db.getAllOrders({ guestId: guestId });
  res.json({ success: true, orders: orders || [] });
});

// Place new order
router.post("/orders", (req, res) => {
  try {
    const { items, totalAmount, guestId, roomNumber } = req.body;
    const db = getInMemoryDB(req);
    const io = req.app.get("io");
    
    orderCounter++;

    // Create order object
    const order = {
      orderNumber: `ORD-${Date.now()}-${orderCounter}`,
      hotelId: "default_hotel",
      roomNumber: roomNumber || "201",
      guestId: guestId || "guest_" + Date.now(),
      items: items || [],
      totalAmount: totalAmount || 0,
      subtotal: totalAmount ? Math.round(totalAmount / 1.05) : 0,
      tax: totalAmount ? Math.round(totalAmount * 0.05) : 0,
      serviceCharge: totalAmount ? Math.round(totalAmount * 0.02) : 0,
      status: "pending",
      statusHistory: [{ status: "pending", timestamp: new Date(), note: "Order placed" }],
      paymentStatus: "pending",
      paymentMethod: "wallet",
      estimatedDeliveryTime: 15,
    };

    // Save order to DB
    const savedOrder = db.createOrder(order);
    console.log(`[GUEST] Order placed - ${order.orderNumber}`);

    // Emit to hotelier via Socket.io
    io.emit("new_order_placed", {
      success: true,
      order: savedOrder,
      timestamp: new Date(),
      notification: {
        type: "NEW_ORDER",
        sound: "continuous_beep",
        beepFrequency: 800,
        beepVolume: 0.5,
        message: `New order from Room ${order.roomNumber}: ₹${order.totalAmount}`,
      },
    });

    console.log("[SOCKET] Emitted new_order_placed event to all hoteliers");

    res.json({
      success: true,
      message: "Order placed successfully",
      order: savedOrder,
    });
  } catch (error) {
    console.error("[GUEST] Error placing order:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to place order",
    });
  }
});

// Get order details
router.get("/orders/:orderId", (req, res) => {
  const db = getInMemoryDB(req);
  const order = db.getOrderById(req.params.orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: "Order not found" });
  }
  res.json({ success: true, order });
});

// Get current billing/pending amount
router.get("/billing", (req, res) => {
  const db = getInMemoryDB(req);
  const guestId = req.headers["x-guest-id"];
  const bill = db.getBillByGuest(guestId);
  res.json({ 
    success: true, 
    bill: bill || { guestId, pendingAmount: 0, items: [], paymentStatus: "completed" } 
  });
});

// Checkout and payment
router.post("/checkout", (req, res) => {
  try {
    const { billId, paymentMethod, totalAmount, guestId } = req.body;
    const db = getInMemoryDB(req);
    
    if (billId) {
      const updatedBill = db.updateBill(billId, { 
        paymentStatus: "completed", 
        paymentMethod, 
        paidAt: new Date() 
      });
      res.json({ success: true, message: "Payment successful", bill: updatedBill });
    } else {
      // Create new bill and mark as paid
      const bill = db.createBill({
        guestId,
        totalAmount,
        paymentMethod,
        paymentStatus: "completed",
        items: [],
        paidAt: new Date(),
      });
      res.json({ success: true, message: "Payment successful", bill });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add payment to existing bill
router.post("/billing/payment", (req, res) => {
  try {
    const { guestId, amount, paymentMethod } = req.body;
    const db = getInMemoryDB(req);
    
    const bill = db.getBillByGuest(guestId);
    if (bill) {
      const updatedBill = db.updateBill(bill._id, { 
        paymentStatus: "completed", 
        paymentMethod, 
        paidAt: new Date() 
      });
      res.json({ success: true, message: "Payment added", bill: updatedBill });
    } else {
      res.status(404).json({ success: false, message: "No pending bill" });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
