const express = require("express");
const router = express.Router();

/**
 * Hotelier Routes
 * Base path: /api/hotelier
 */

function getInMemoryDB(req) {
  return req.app.get("inMemoryDB");
}

// GET /api/hotelier/menu - Get hotel menu
router.get("/menu", (req, res) => {
  const db = getInMemoryDB(req);
  const hotelId = "default_hotel";
  const menu = db.getMenuByHotel(hotelId);
  res.json({ success: true, menu: menu || [] });
});

// POST /api/hotelier/menu - Create/Update menu
router.post("/menu", (req, res) => {
  try {
    const { name, category, price, available } = req.body;
    const db = getInMemoryDB(req);
    
    if (!name || !category || !price) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const item = db.createMenuItem({
      hotelId: "default_hotel",
      name,
      category,
      price,
      available: available !== undefined ? available : true,
    });

    res.json({ success: true, message: "Menu item added", item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE menu item
router.put("/menu/:itemId", (req, res) => {
  try {
    const { itemId } = req.params;
    const { name, category, price, available } = req.body;
    const db = getInMemoryDB(req);

    const item = db.updateMenuItem(itemId, { name, category, price, available });
    if (!item) {
      return res.status(404).json({ success: false, message: "Menu item not found" });
    }

    res.json({ success: true, message: "Menu item updated", item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE menu item
router.delete("/menu/:itemId", (req, res) => {
  try {
    const { itemId } = req.params;
    const db = getInMemoryDB(req);

    const deleted = db.deleteMenuItem(itemId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Menu item not found" });
    }

    res.json({ success: true, message: "Menu item deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/hotelier/orders - Get all orders
router.get("/orders", (req, res) => {
  const db = getInMemoryDB(req);
  const orders = db.getAllOrders();
  res.json({ success: true, orders: orders || [] });
});

// GET /api/hotelier/orders/:orderNumber - Get order by number
router.get("/orders/:orderNumber", (req, res) => {
  const db = getInMemoryDB(req);
  const order = db.getOrderByNumber(req.params.orderNumber);
  if (!order) {
    return res.status(404).json({ success: false, message: "Order not found" });
  }
  res.json({ success: true, order });
});

// PATCH /api/hotelier/orders/:orderId - Update order status
router.patch("/orders/:orderId", (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, note } = req.body;
    const db = getInMemoryDB(req);
    const io = req.app.get("io");

    const validStatuses = ["pending", "confirmed", "preparing", "ready", "delivered", "rejected"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const order = db.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Update order with new status
    const statusHistory = order.statusHistory || [];
    statusHistory.push({ status, timestamp: new Date(), note: note || "" });

    const updatedOrder = db.updateOrder(orderId, { 
      status, 
      statusHistory,
      deliveredAt: status === "delivered" ? new Date() : order.deliveredAt,
      rejectionReason: status === "rejected" ? note : order.rejectionReason,
    });

    // Emit status update to guest
    io.emit(`order_status_${order.guestId}`, {
      success: true,
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: status,
      order: updatedOrder,
      timestamp: new Date(),
    });

    console.log(`[HOTELIER] Order ${order.orderNumber} (${order._id}) status updated to ${status} - Emitting to guest ${order.guestId}`, updatedOrder);

    res.json({ success: true, message: "Order status updated", order: updatedOrder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/hotelier/analytics - Get revenue and stats
router.get("/analytics", (req, res) => {
  try {
    const db = getInMemoryDB(req);
    const orders = db.getAllOrders();

    const totalOrders = orders.length;
    const deliveredOrders = orders.filter(o => o.status === "delivered").length;
    const rejectedOrders = orders.filter(o => o.status === "rejected").length;
    const pendingOrders = orders.filter(o => o.status === "pending").length;
    const totalRevenue = orders
      .filter(o => o.status === "delivered")
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const todayOrders = orders.filter(o => {
      const orderDate = new Date(o.createdAt);
      const today = new Date();
      return orderDate.toDateString() === today.toDateString();
    }).length;

    const todayRevenue = orders
      .filter(o => {
        const orderDate = new Date(o.createdAt);
        const today = new Date();
        return orderDate.toDateString() === today.toDateString() && o.status === "delivered";
      })
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    res.json({
      success: true,
      analytics: {
        totalOrders,
        deliveredOrders,
        rejectedOrders,
        pendingOrders,
        totalRevenue,
        todayOrders,
        todayRevenue,
        averageOrderValue: totalOrders > 0 ? Math.round(totalRevenue / deliveredOrders) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
