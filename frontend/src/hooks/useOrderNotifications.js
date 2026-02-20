import { useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import notificationSoundService from "../services/NotificationSoundService";

/**
 * useOrderNotifications Hook
 * Manages real-time order notifications for hoteliers
 * Handles Socket.io connection and beep sound management
 */

const useOrderNotifications = (hotelId, userId) => {
  const [orders, setOrders] = useState([]);
  const [currentNotification, setCurrentNotification] = useState(null);
  const [stats, setStats] = useState(null);
  const socketRef = useRef(null);
  const notificationQueueRef = useRef([]);

  // Initialize Socket.io connection
  useEffect(() => {
    if (!hotelId) return;

    // Connect to Socket.io server
    const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";
    const socket = io(SOCKET_URL, {
      auth: {
        userId: userId,
        hotelId: hotelId,
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    // Events
    socket.on("connect", () => {
      console.log("🔗 Connected to real-time notifications");

      // Join hotelier room for this hotel
      socket.emit("join_hotelier_room", hotelId);
    });

    socket.on("room_joined", (data) => {
      console.log("✅ Joined notification room:", data.roomName);
    });

    /**
     * NEW ORDER PLACED - With beep sound trigger
     */
    socket.on("new_order_placed", (data) => {
      console.log("🔔 New order notification received:", data);

      if (data.order) {
        // Add to notification queue
        notificationQueueRef.current.push(data.order);

        // Show notification and trigger beep
        setCurrentNotification(data.order);

        // Update orders list
        setOrders((prev) => [data.order, ...prev]);
      }
    });

    /**
     * ORDER ACCEPTED - Stops beep sound
     */
    socket.on("order_accepted", (data) => {
      console.log("✅ Order accepted notification:", data);

      if (data.stopBeep) {
        // Stop beep sound immediately
        if (notificationSoundService.isBeeping()) {
          notificationSoundService.stopBeep();
          console.log("✅ Beep sound stopped - Order accepted");
        }
      }

      // Remove from current notification
      if (currentNotification?._id === data.orderId) {
        setCurrentNotification(null);
      }

      // Update orders list
      setOrders((prev) =>
        prev.map((order) =>
          order._id === data.orderId ? { ...order, status: "confirmed" } : order
        )
      );
    });

    /**
     * ORDER REJECTED - Stops beep sound
     */
    socket.on("order_rejected", (data) => {
      console.log("❌ Order rejected notification:", data);

      if (data.stopBeep) {
        // Stop beep sound immediately
        if (notificationSoundService.isBeeping()) {
          notificationSoundService.stopBeep();
          console.log("✅ Beep sound stopped - Order rejected");
        }
      }

      // Remove from current notification
      if (currentNotification?._id === data.orderId) {
        setCurrentNotification(null);
      }

      // Update orders list
      setOrders((prev) =>
        prev.map((order) =>
          order._id === data.orderId ? { ...order, status: "rejected" } : order
        )
      );
    });

    /**
     * ORDER STATUS CHANGED
     */
    socket.on("order_status_changed", (data) => {
      console.log("📊 Order status changed:", data);

      setOrders((prev) =>
        prev.map((order) =>
          order._id === data.orderId
            ? { ...order, status: data.newStatus }
            : order
        )
      );
    });

    socket.on("disconnect", () => {
      console.log("❌ Disconnected from real-time notifications");
      // Stop any playing beep on disconnect
      if (notificationSoundService.isBeeping()) {
        notificationSoundService.stopBeep();
      }
    });

    socket.on("error", (error) => {
      console.error("Socket.io error:", error);
    });

    // Cleanup on unmount
    return () => {
      if (notificationSoundService.isBeeping()) {
        notificationSoundService.stopBeep();
      }
      socket.disconnect();
    };
  }, [hotelId, userId]);

  /**
   * Accept order - Stops beep and updates status
   */
  const acceptOrder = async (orderId) => {
    try {
      // Stop beep immediately
      if (notificationSoundService.isBeeping()) {
        notificationSoundService.stopBeep();
      }

      // Emit socket event
      socketRef.current?.emit("accept_order", {
        orderId: orderId,
        orderNumber: currentNotification?.orderNumber,
        hotelId: hotelId,
        guestId: currentNotification?.guestId,
      });

      // Clear notification
      setCurrentNotification(null);

      // API call to backend
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/hotelier/orders/${orderId}/accept`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        console.log("✅ Order accepted successfully");
      }
    } catch (error) {
      console.error("Error accepting order:", error);
    }
  };

  /**
   * Reject order - Stops beep and updates status
   */
  const rejectOrder = async (orderId, reason = "Not specified") => {
    try {
      // Stop beep immediately
      if (notificationSoundService.isBeeping()) {
        notificationSoundService.stopBeep();
      }

      // Emit socket event
      socketRef.current?.emit("reject_order", {
        orderId: orderId,
        orderNumber: currentNotification?.orderNumber,
        hotelId: hotelId,
        guestId: currentNotification?.guestId,
        reason: reason,
      });

      // Clear notification
      setCurrentNotification(null);

      // API call to backend
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/hotelier/orders/${orderId}/reject`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reason }),
        }
      );

      if (response.ok) {
        console.log("✅ Order rejected successfully");
      }
    } catch (error) {
      console.error("Error rejecting order:", error);
    }
  };

  return {
    currentNotification,
    orders,
    stats,
    acceptOrder,
    rejectOrder,
    isBeeping: () => notificationSoundService.isBeeping(),
  };
};

export default useOrderNotifications;
