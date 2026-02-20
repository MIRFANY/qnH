const Order = require("../models/Order");
const Billing = require("../models/Billing");
const Hotel = require("../models/Hotel");

/**
 * Hotelier Order Controller
 * Handles order management, acceptance, and rejection
 */

// Get all orders for a hotel
exports.getHotelOrders = async (req, res) => {
  try {
    const { hotelId } = req.params;
    const { status, sort = "-createdAt" } = req.query;

    // Build filter
    const filter = { hotelId };
    if (status) {
      filter.status = status;
    }

    // Fetch orders
    const orders = await Order.find(filter)
      .sort(sort)
      .populate("guestId", "name mobileNumber")
      .populate("items.menuItemId");

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Error fetching hotel orders:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/**
 * ACCEPT ORDER
 * Hotelier accepts an order
 * Updates status: pending → confirmed
 * Stops beep sound on hotelier device
 */
exports.acceptOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const io = req.app.get("io");

    // Find and update order
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        status: "confirmed",
        notificationSent: true,
        $push: {
          statusHistory: {
            status: "confirmed",
            note: "Order accepted by hotelier",
          },
        },
      },
      { new: true }
    )
      .populate("guestId", "name mobileNumber")
      .populate("hotelId");

    if (!order) {
      return res.status(404).json({
        success: false,
        error: "Order not found",
      });
    }

    // Send Socket.io event to stop beep and update all hoteliers
    io.to(`hotel_${order.hotelId._id}_orders`).emit("order_accepted", {
      success: true,
      orderId: order._id,
      orderNumber: order.orderNumber,
      stopBeep: true, // 🔊 STOP BEEP SOUND
      message: `Order ${order.orderNumber} from Room ${order.roomNumber} has been accepted!`,
    });

    // Notify guest about acceptance
    io.to(`guest_${order.guestId._id}`).emit("order_status_updated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: "confirmed",
      message: "✅ Your order has been accepted! Estimated delivery: 30 minutes",
      icon: "✅",
    });

    console.log(`✅ Order ${order.orderNumber} accepted by hotelier`);

    res.json({
      success: true,
      message: "Order accepted successfully",
      order,
    });
  } catch (error) {
    console.error("Error accepting order:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/**
 * REJECT ORDER
 * Hotelier rejects an order
 * Updates status: pending → rejected
 * Stops beep sound on hotelier device
 * Refunds money to guest wallet
 */
exports.rejectOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason = "Not specified" } = req.body;
    const io = req.app.get("io");

    // Find order
    let order = await Order.findById(orderId).populate("guestId hotelId");

    if (!order) {
      return res.status(404).json({
        success: false,
        error: "Order not found",
      });
    }

    // Update order status
    order.status = "rejected";
    order.rejectionReason = reason;
    order.statusHistory.push({
      status: "rejected",
      note: `Order rejected - Reason: ${reason}`,
    });

    await order.save();

    // Update billing - remove this order from pending amount if it was added
    const billing = await Billing.findOne({
      guestId: order.guestId._id,
      roomNumber: order.roomNumber,
      status: "active",
    });

    if (billing) {
      // Remove order from line items
      billing.lineItems = billing.lineItems.filter(
        (item) => item.orderId.toString() !== orderId
      );

      // Recalculate totals
      billing.subtotal = billing.lineItems.reduce(
        (sum, item) => sum + item.amount,
        0
      );
      billing.totalAmount = billing.subtotal; // Recalculate with any charges
      billing.pendingAmount = billing.totalAmount - billing.paidAmount;

      await billing.save();
    }

    // Send Socket.io event to stop beep and notify hoteliers
    io.to(`hotel_${order.hotelId._id}_orders`).emit("order_rejected", {
      success: true,
      orderId: order._id,
      orderNumber: order.orderNumber,
      reason: reason,
      stopBeep: true, // 🔊 STOP BEEP SOUND
      message: `Order ${order.orderNumber} from Room ${order.roomNumber} rejected - ${reason}`,
    });

    // Notify guest about rejection
    io.to(`guest_${order.guestId._id}`).emit("order_status_updated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: "rejected",
      reason: reason,
      message: `❌ Your order has been rejected. Reason: ${reason}`,
      icon: "❌",
    });

    console.log(`❌ Order ${order.orderNumber} rejected - Reason: ${reason}`);

    res.json({
      success: true,
      message: "Order rejected successfully",
      reason: reason,
      order,
    });
  } catch (error) {
    console.error("Error rejecting order:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/**
 * UPDATE ORDER STATUS
 * Hotelier updates order status (preparing → ready → delivered)
 */
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { newStatus, estimatedTime } = req.body;
    const io = req.app.get("io");

    // Validate status
    const validStatuses = ["preparing", "ready", "delivered"];
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        error: "Invalid status",
      });
    }

    // Update order
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        status: newStatus,
        estimatedDeliveryTime: estimatedTime || undefined,
        $push: {
          statusHistory: {
            status: newStatus,
            note: `Order status updated to ${newStatus}`,
          },
        },
      },
      { new: true }
    ).populate("guestId hotelId");

    if (!order) {
      return res.status(404).json({
        success: false,
        error: "Order not found",
      });
    }

    // Prepare status message
    const statusMessages = {
      preparing: "🍳 Your order is being prepared in the kitchen",
      ready: "📦 Your order is ready for delivery",
      delivered: "✅ Your order has been delivered",
    };

    // Notify guest about status update
    io.to(`guest_${order.guestId._id}`).emit("order_status_updated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: newStatus,
      estimatedTime: estimatedTime,
      message: statusMessages[newStatus],
      icon: newStatus === "delivered" ? "✅" : "📦",
    });

    // Notify hoteliers
    io.to(`hotel_${order.hotelId._id}_orders`).emit("order_status_changed", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      newStatus: newStatus,
      roomNumber: order.roomNumber,
    });

    console.log(`📊 Order ${order.orderNumber} status updated to ${newStatus}`);

    res.json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/**
 * GET ORDER DETAILS
 */
exports.getOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate("guestId", "name mobileNumber")
      .populate("hotelId", "name");

    if (!order) {
      return res.status(404).json({
        success: false,
        error: "Order not found",
      });
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Error fetching order details:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/**
 * GET HOTELIER DASHBOARD STATS
 */
exports.getHotelierStats = async (req, res) => {
  try {
    const { hotelId } = req.params;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get counts
    const pendingCount = await Order.countDocuments({
      hotelId,
      status: "pending",
      createdAt: { $gte: today },
    });

    const confirmedCount = await Order.countDocuments({
      hotelId,
      status: "confirmed",
      createdAt: { $gte: today },
    });

    const deliveredCount = await Order.countDocuments({
      hotelId,
      status: "delivered",
      createdAt: { $gte: today },
    });

    const rejectedCount = await Order.countDocuments({
      hotelId,
      status: "rejected",
      createdAt: { $gte: today },
    });

    // Get revenue
    const revenue = await Order.aggregate([
      {
        $match: {
          hotelId,
          status: "delivered",
          createdAt: { $gte: today },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
        },
      },
    ]);

    // Get top orders by amount
    const topOrders = await Order.find({
      hotelId,
      createdAt: { $gte: today },
    })
      .sort({ totalAmount: -1 })
      .limit(5)
      .select("orderNumber roomNumber totalAmount items createdAt");

    res.json({
      success: true,
      stats: {
        pendingOrders: pendingCount,
        confirmedOrders: confirmedCount,
        deliveredOrders: deliveredCount,
        rejectedOrders: rejectedCount,
        todayRevenue: revenue[0]?.total || 0,
        topOrders,
      },
    });
  } catch (error) {
    console.error("Error fetching hotelier stats:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};
