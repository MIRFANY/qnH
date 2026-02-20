const express = require("express");
const router = express.Router();

/**
 * Admin Routes
 * Base path: /api/admin
 */

function getInMemoryDB(req) {
  return req.app.get("inMemoryDB");
}

// Get dashboard stats
router.get("/dashboard", (req, res) => {
  try {
    const db = getInMemoryDB(req);
    const users = db.users || [];
    const orders = db.orders || [];
    
    const hoteliers = users.filter(u => u.role === 'hotelier').length;
    const guests = users.filter(u => u.role === 'guest').length;
    const totalOrders = orders.length;
    const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
    const totalRevenue = orders
      .filter(o => o.status === 'delivered')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    res.json({
      success: true,
      stats: {
        totalHoteliers: hoteliers,
        totalGuests: guests,
        totalOrders: totalOrders,
        deliveredOrders: deliveredOrders,
        pendingOrders: totalOrders - deliveredOrders,
        totalRevenue: totalRevenue,
        averageOrderValue: totalOrders > 0 ? Math.round(totalRevenue / deliveredOrders) : 0,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all hoteliers
router.get("/hoteliers", (req, res) => {
  try {
    const db = getInMemoryDB(req);
    const hoteliers = db.users.filter(u => u.role === 'hotelier');
    res.json({ success: true, hoteliers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get active guests
router.get("/guests", (req, res) => {
  try {
    const db = getInMemoryDB(req);
    const guests = db.users.filter(u => u.role === 'guest');
    res.json({ success: true, guests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all orders across hotels
router.get("/orders", (req, res) => {
  try {
    const db = getInMemoryDB(req);
    const orders = db.orders || [];
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get revenue analytics
router.get("/analytics/revenue", (req, res) => {
  try {
    const db = getInMemoryDB(req);
    const orders = db.orders || [];
    const hoteliers = db.users.filter(u => u.role === 'hotelier');

    // Revenue by hotelier
    const revenueByHotelier = hoteliers.map(h => ({
      hotelierName: h.name,
      hotelId: h._id,
      revenue: orders
        .filter(o => o.hotelId === h._id && o.status === 'delivered')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0),
      totalOrders: orders.filter(o => o.hotelId === h._id).length,
    }));

    // Daily revenue
    const dailyRevenue = {};
    orders.forEach(order => {
      if (order.status === 'delivered') {
        const date = new Date(order.createdAt).toLocaleDateString();
        dailyRevenue[date] = (dailyRevenue[date] || 0) + (order.totalAmount || 0);
      }
    });

    res.json({
      success: true,
      analytics: {
        totalRevenue: orders
          .filter(o => o.status === 'delivered')
          .reduce((sum, o) => sum + (o.totalAmount || 0), 0),
        revenueByHotelier,
        dailyRevenue,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
