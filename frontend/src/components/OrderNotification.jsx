import React, { useState, useEffect } from "react";
import notificationSoundService from "../services/NotificationSoundService";
import "./OrderNotification.css";

/**
 * Order Notification Component for Hotelier Portal
 * Displays incoming orders with continuous beep sound
 * Beep stops only when hotelier accepts or rejects order
 */

const OrderNotification = ({ notification, onAccept, onReject }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  // Start beep when notification arrives
  useEffect(() => {
    if (notification) {
      // Resume audio context on first user interaction
      if (notificationSoundService.audioContext.state === "suspended") {
        document.addEventListener(
          "click",
          () => {
            notificationSoundService.audioContext.resume();
          },
          { once: true },
        );
      }

      // Start continuous beep
      notificationSoundService.startBeep(
        800, // 800Hz frequency
        500, // 500ms duration per beep
        0.5, // 50% volume
      );
      setIsPlaying(true);
    }

    return () => {
      // Cleanup: stop beep when component unmounts
      if (notificationSoundService.isBeeping()) {
        notificationSoundService.stopBeep();
        setIsPlaying(false);
      }
    };
  }, [notification]);

  // Handle Accept action
  const handleAccept = () => {
    // Stop beep immediately
    notificationSoundService.stopBeep();
    setIsPlaying(false);

    // Call parent handler
    onAccept(notification);

    console.log(`✅ Order ${notification.orderNumber} accepted`);
  };

  // Handle Reject action
  const handleReject = () => {
    // Stop beep immediately
    notificationSoundService.stopBeep();
    setIsPlaying(false);

    // Call parent handler
    onReject(notification);

    console.log(`❌ Order ${notification.orderNumber} rejected`);
  };

  if (!notification) return null;

  const { orderNumber, roomNumber, items, totalAmount, guestName } =
    notification;

  return (
    <div className={`order-notification ${isPlaying ? "beeping" : ""}`}>
      {/* Header with notification title */}
      <div className="notification-header">
        <div className="header-content">
          <h2>🔔 New Order Alert</h2>
          <span className="order-number">Order #{orderNumber}</span>
        </div>

        {/* Beep indicator */}
        {isPlaying && (
          <div className="beep-indicator">
            <div className="beep-pulse"></div>
            <span className="beep-text">🔊 Beeping...</span>
          </div>
        )}
      </div>

      {/* Order details */}
      <div className="notification-body">
        {/* Room and guest info */}
        <div className="order-info-section">
          <div className="info-box">
            <span className="label">Room Number:</span>
            <span className="value room-number">{roomNumber}</span>
          </div>
          {guestName && (
            <div className="info-box">
              <span className="label">Guest:</span>
              <span className="value">{guestName}</span>
            </div>
          )}
        </div>

        {/* Ordered items */}
        <div className="items-section">
          <h3>📦 Items Ordered:</h3>
          <div className="items-list">
            {items.map((item, index) => (
              <div key={index} className="item-row">
                <span className="item-name">
                  {item.itemName} × {item.quantity}
                </span>
                <span className="item-price">₹{item.subtotal}</span>
              </div>
            ))}
          </div>

          {/* Total amount */}
          <div className="total-section">
            <span className="label">Total Amount:</span>
            <span className="total-amount">₹{totalAmount}</span>
          </div>
        </div>

        {/* Beep sound status */}
        {isPlaying && (
          <div className="beep-status-box">
            <p>
              🔊 <strong>Beep sound is active</strong>
            </p>
            <p>Click "ACCEPT" or "REJECT" to stop the beep</p>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="notification-actions">
        <button
          className="btn btn-accept"
          onClick={handleAccept}
          disabled={!isPlaying}
        >
          ✅ ACCEPT ORDER (Beep Stops)
        </button>
        <button
          className="btn btn-reject"
          onClick={handleReject}
          disabled={!isPlaying}
        >
          ❌ REJECT ORDER (Beep Stops)
        </button>
      </div>

      {/* Timestamp */}
      <div className="notification-footer">
        <small>⏰ {new Date().toLocaleTimeString()}</small>
      </div>
    </div>
  );
};

export default OrderNotification;
