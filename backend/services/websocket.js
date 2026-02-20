/**
 * WebSocket Event Handlers for Real-Time Notifications
 * Manages Socket.io events for order notifications, status updates, and real-time communication
 */

const orderSocketHandler = (socket, io) => {
  // Store socket connection logs
  const socketId = socket.id;
  console.log(`✅ Socket connected: ${socketId}`);

  /**
   * JOIN HOTELIER ROOM
   * Hotelier joins a room specific to their hotel
   * Allows broadcasts to only that hotel's hoteliers
   */
  socket.on("join_hotelier_room", (hotelId) => {
    const roomName = `hotel_${hotelId}_orders`;
    socket.join(roomName);
    console.log(`🏨 Hotelier ${socketId} joined room: ${roomName}`);

    socket.emit("room_joined", {
      success: true,
      roomName: roomName,
      message: "Successfully connected to hotel order notifications",
    });
  });

  /**
   * JOIN GUEST ROOM
   * Guest joins a room specific to their order tracking
   */
  socket.on("join_guest_room", (guestId) => {
    const roomName = `guest_${guestId}`;
    socket.join(roomName);
    console.log(`👥 Guest ${socketId} joined room: ${roomName}`);

    socket.emit("room_joined", {
      success: true,
      roomName: roomName,
      message: "Connected to order tracking",
    });
  });

  /**
   * NEW ORDER PLACED EVENT
   * Triggered when a guest places an order
   * Sends notification to all hoteliers in that hotel
   *
   * Data Structure:
   * {
   *   orderNumber: "ORD-1707988200000-1",
   *   hotelId: "64b8f4c2a1b2c3d4e5f6g7",
   *   roomNumber: "201",
   *   guestName: "John Doe",
   *   items: [
   *     { itemName: "Water Bottle", quantity: 2, price: 30, subtotal: 60 },
   *     { itemName: "Tea", quantity: 1, price: 40, subtotal: 40 }
   *   ],
   *   subtotal: 100,
   *   serviceCharge: 10,
   *   tax: 12,
   *   totalAmount: 122
   * }
   */
  socket.on("place_order", (orderData) => {
    try {
      const hotelId = orderData.hotelId;
      const hotelierRoomName = `hotel_${hotelId}_orders`;

      console.log(`📦 New order placed: ${orderData.orderNumber} in hotel ${hotelId}`);

      // Broadcast to all hoteliers in this hotel with continuous beep trigger
      io.to(hotelierRoomName).emit("new_order_placed", {
        success: true,
        order: orderData,
        timestamp: new Date(),
        notification: {
          type: "NEW_ORDER",
          sound: "continuous_beep", // Trigger continuous beep on client
          beepFrequency: 800, // Hz
          beepVolume: 0.5, // 50%
          message: `New order from Room ${orderData.roomNumber}: ₹${orderData.totalAmount}`,
        },
      });

      // Also send to guest confirmation
      io.to(`guest_${orderData.guestId}`).emit("order_placed_confirmation", {
        success: true,
        orderNumber: orderData.orderNumber,
        status: "pending",
        message: "Order placed successfully. Waiting for hotelier confirmation...",
        estimatedTime: orderData.estimatedDeliveryTime || 30,
      });

      console.log(
        `✅ Order notification sent to hoteliers in room: ${hotelierRoomName}`
      );
    } catch (error) {
      console.error("Error handling place_order event:", error);
      socket.emit("error", {
        message: "Failed to process order",
        error: error.message,
      });
    }
  });

  /**
   * ORDER ACCEPTED EVENT
   * Triggered when hotelier accepts an order
   * Stops beep sound and updates order status
   */
  socket.on("accept_order", (orderData) => {
    try {
      const { orderId, orderNumber, hotelId, guestId } = orderData;

      console.log(`✅ Order accepted: ${orderNumber}`);

      // Notify all hoteliers that order was accepted (remove notification)
      io.to(`hotel_${hotelId}_orders`).emit("order_accepted", {
        success: true,
        orderId: orderId,
        orderNumber: orderNumber,
        message: `Order ${orderNumber} has been accepted. Notify kitchen staff!`,
        stopBeep: true, // Signal to stop beep sound
      });

      // Notify guest that order was accepted
      io.to(`guest_${guestId}`).emit("order_status_updated", {
        orderId: orderId,
        orderNumber: orderNumber,
        status: "confirmed",
        message: "Your order has been accepted! Estimated delivery: 30 minutes",
        icon: "✅",
      });

      console.log(
        `📢 Accept notification sent for order: ${orderNumber} to hoteliers and guest`
      );
    } catch (error) {
      console.error("Error handling accept_order event:", error);
      socket.emit("error", {
        message: "Failed to accept order",
        error: error.message,
      });
    }
  });

  /**
   * ORDER REJECTED EVENT
   * Triggered when hotelier rejects an order
   * Stops beep sound and notifies guest with rejection reason
   */
  socket.on("reject_order", (orderData) => {
    try {
      const { orderId, orderNumber, hotelId, guestId, reason } = orderData;

      console.log(`❌ Order rejected: ${orderNumber} - Reason: ${reason}`);

      // Notify all hoteliers that order was rejected
      io.to(`hotel_${hotelId}_orders`).emit("order_rejected", {
        success: true,
        orderId: orderId,
        orderNumber: orderNumber,
        reason: reason,
        stopBeep: true, // Signal to stop beep sound
      });

      // Notify guest that order was rejected
      io.to(`guest_${guestId}`).emit("order_status_updated", {
        orderId: orderId,
        orderNumber: orderNumber,
        status: "rejected",
        reason: reason,
        message: `Your order has been rejected. Reason: ${reason}`,
        icon: "❌",
      });

      console.log(
        `📢 Rejection notification sent for order: ${orderNumber} to hoteliers and guest`
      );
    } catch (error) {
      console.error("Error handling reject_order event:", error);
      socket.emit("error", {
        message: "Failed to reject order",
        error: error.message,
      });
    }
  });

  /**
   * UPDATE ORDER STATUS
   * Triggered when order status changes (Preparing → Ready → Delivered)
   */
  socket.on("update_order_status", (orderData) => {
    try {
      const { orderId, orderNumber, newStatus, guestId, estimatedTime } =
        orderData;

      console.log(`📊 Order status updated: ${orderNumber} → ${newStatus}`);

      // Notify guest about status update
      io.to(`guest_${guestId}`).emit("order_status_updated", {
        orderId: orderId,
        orderNumber: orderNumber,
        status: newStatus,
        estimatedTime: estimatedTime,
        statusMessages: {
          preparing: "🍳 Your order is being prepared in the kitchen",
          ready: "📦 Your order is ready for delivery",
          delivered: "✅ Your order has been delivered",
        },
        message: orderData.message || `Order status: ${newStatus}`,
      });

      console.log(`✅ Status update sent to guest: ${guestId}`);
    } catch (error) {
      console.error("Error handling update_order_status event:", error);
      socket.emit("error", {
        message: "Failed to update order status",
        error: error.message,
      });
    }
  });

  /**
   * DISCONNECT EVENT
   * Cleanup when socket disconnects
   */
  socket.on("disconnect", () => {
    console.log(`❌ Socket disconnected: ${socketId}`);

    // If beep was playing, stop it
    io.emit("beep_stop", {
      reason: "Socket disconnected",
      socketId: socketId,
    });
  });

  /**
   * ERROR HANDLING
   */
  socket.on("error", (error) => {
    console.error(`🔴 Socket error for ${socketId}:`, error);
  });
};

module.exports = orderSocketHandler;
