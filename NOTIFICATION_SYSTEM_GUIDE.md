# 🔊 Real-Time Notification System with Continuous Beep Sound - Technical Implementation Guide

## Overview

This document provides a detailed technical explanation of how the **real-time order notification system with continuous beep sound** works in the Hotel Room Service Management App.

---

## 🎯 Feature Requirements

When a guest places an order:

1. ✅ Hotelier receives a real-time notification
2. ✅ A continuous beeping sound starts automatically (🔊)
3. ✅ Beep sound repeats every 1 second
4. ✅ Beep sound **MUST STOP** when hotelier clicks:
   - **Accept** button → Order confirmed
   - **Reject** button → Order rejected
5. ✅ Guest receives status updates in real-time

---

## 🏗️ Architecture Components

### 1. Frontend Components

#### A. NotificationSoundService.js

**Purpose**: Generate and manage the beep sound using Web Audio API

```
┌─────────────────────────────────────────────────────┐
│     NotificationSoundService (Singleton)            │
├─────────────────────────────────────────────────────┤
│ Properties:                                         │
│  • audioContext: Web Audio API context              │
│  • oscillator: Sine wave generator                  │
│  • gainNode: Volume controller                      │
│  • isPlaying: Boolean flag                          │
│  • beepFrequency: 800Hz                             │
│  • beepDuration: 500ms                              │
│  • beepVolume: 50%                                  │
│  • beepInterval: 1000ms (repeat every 1 sec)       │
│                                                     │
│ Methods:                                            │
│  • initializeAudio(): Initialize Audio API          │
│  • startBeep(freq, duration, volume)                │
│  • playBeep(): Play one beep                        │
│  • stopBeep(): Stop all beeps                       │
│  • isBeeping(): Check if beeping                    │
│  • setVolume(vol): Adjust volume                    │
└─────────────────────────────────────────────────────┘
```

**Technical Details**:

```javascript
// How beep sound is generated:
const audioContext = new AudioContext();
const oscillator = audioContext.createOscillator(); // Creates sine wave
oscillator.type = "sine"; // Smooth tone
oscillator.frequency.value = 800; // Hz

const gainNode = audioContext.createGain();
gainNode.gain.value = 0.5; // Volume: 50%

oscillator.connect(gainNode);
gainNode.connect(audioContext.destination);

// Play for 500ms
oscillator.start(currentTime);
oscillator.stop(currentTime + 0.5); // 500ms duration

// Repeat every 1000ms (1 second)
setInterval(() => playBeep(), 1000);
```

#### B. OrderNotification.jsx Component

**Purpose**: Display notification UI with beep sound trigger

```
┌──────────────────────────────────────────────────────┐
│       OrderNotification Component                    │
├──────────────────────────────────────────────────────┤
│ Props:                                               │
│  • notification: Order data object                   │
│  • onAccept: Callback when hotelier accepts          │
│  • onReject: Callback when hotelier rejects          │
│                                                      │
│ State:                                               │
│  • isPlaying: Beep status                            │
│  • isExpanded: UI expansion state                    │
│                                                      │
│ Rendering:                                           │
│  1. Header (with beeping indicator animation)        │
│  2. Order details (Room, Items, Total)               │
│  3. Beep status message                              │
│  4. Action buttons:                                  │
│     • ✅ ACCEPT (stops beep)                          │
│     • ❌ REJECT (stops beep)                          │
│  5. Timestamp footer                                 │
│                                                      │
│ Lifecycle:                                           │
│  • useEffect: Start beep on notification arrival     │
│  • handleAccept: Stop beep, emit accept event        │
│  • handleReject: Stop beep, emit reject event        │
│  • Cleanup: Stop beep on unmount                     │
└──────────────────────────────────────────────────────┘
```

#### C. useOrderNotifications.js Hook

**Purpose**: Manage Socket.io real-time communication

```
┌──────────────────────────────────────────────────────┐
│    useOrderNotifications React Hook                  │
├──────────────────────────────────────────────────────┤
│ State:                                               │
│  • orders: Array of pending orders                   │
│  • currentNotification: Active notification          │
│  • stats: Dashboard statistics                       │
│                                                      │
│ Socket Events Listened:                              │
│                                                      │
│  1. "new_order_placed"                               │
│     └─► Show notification + Start beep               │
│     └─► Add to orders list                           │
│                                                      │
│  2. "order_accepted"                                 │
│     └─► Stop beep (IMPORTANT!)                       │
│     └─► Remove from notification                     │
│     └─► Update status to "confirmed"                 │
│                                                      │
│  3. "order_rejected"                                 │
│     └─► Stop beep (IMPORTANT!)                       │
│     └─► Remove from notification                     │
│     └─► Update status to "rejected"                  │
│     └─► Show rejection reason                        │
│                                                      │
│  4. "order_status_changed"                           │
│     └─► Update order status (preparing/ready/etc)    │
│                                                      │
│ Methods Returned:                                    │
│  • acceptOrder(orderId)                              │
│  • rejectOrder(orderId, reason)                      │
│  • isBeeping()                                       │
└──────────────────────────────────────────────────────┘
```

### 2. Backend Components

#### A. WebSocket Service (websocket.js)

**Purpose**: Handle all Socket.io events and emit real-time updates

```
┌──────────────────────────────────────────────────────┐
│          Socket.io Event Handlers                    │
├──────────────────────────────────────────────────────┤
│ Events Emitted:                                      │
│                                                      │
│ 1. "new_order_placed" (to all hoteliers in hotel)   │
│    Payload: {                                        │
│      order: {                                        │
│        orderNumber, roomNumber, items[],             │
│        totalAmount, guestName, ...                   │
│      },                                              │
│      notification: {                                 │
│        type: "NEW_ORDER",                            │
│        sound: "continuous_beep",                     │
│        beepFrequency: 800,                           │
│        beepVolume: 0.5                               │
│      }                                               │
│    }                                                 │
│                                                      │
│ 2. "order_accepted" (when hotelier accepts)         │
│    Payload: {                                        │
│      orderId, orderNumber, stopBeep: true            │
│    }                                                 │
│                                                      │
│ 3. "order_rejected" (when hotelier rejects)         │
│    Payload: {                                        │
│      orderId, orderNumber, reason,                   │
│      stopBeep: true                                  │
│    }                                                 │
│                                                      │
│ 4. "order_status_updated" (to guest)                │
│    Payload: {                                        │
│      orderId, status, message, icon                  │
│    }                                                 │
└──────────────────────────────────────────────────────┘
```

#### B. Hotelier Controller (hotelierController.js)

**Purpose**: Handle API endpoints and update database

```
┌──────────────────────────────────────────────────────┐
│      Hotelier Controller Functions                   │
├──────────────────────────────────────────────────────┤
│ acceptOrder(req, res)                                │
│  1. Find order by ID                                 │
│  2. Update: status = "confirmed"                     │
│  3. Save to database                                 │
│  4. Emit Socket event "order_accepted"               │
│     └─► Hoteliers see update                         │
│     └─► Frontend STOPS beep (stopBeep: true)         │
│  5. Emit Socket event to guest                       │
│     └─► Guest notified: "Order confirmed"            │
│  6. Return success response                          │
│                                                      │
│ rejectOrder(req, res)                                │
│  1. Find order by ID                                 │
│  2. Update: status = "rejected"                      │
│  3. Add rejection reason                             │
│  4. Refund money to guest billing                    │
│  5. Save to database                                 │
│  6. Emit Socket event "order_rejected"               │
│     └─► Hoteliers see update                         │
│     └─► Frontend STOPS beep (stopBeep: true)         │
│  7. Emit Socket event to guest                       │
│     └─► Guest notified: "Order rejected"             │
│     └─► Show rejection reason                        │
│  8. Return success response                          │
│                                                      │
│ updateOrderStatus(req, res)                          │
│  1. Validate new status                              │
│  2. Update order status                              │
│  3. Add to status history                            │
│  4. Emit Socket event to guest                       │
│     └─► "preparing" → Show cooking emoji             │
│     └─► "ready" → Show ready emoji                   │
│     └─► "delivered" → Show delivered emoji           │
│  5. Return updated order                             │
└──────────────────────────────────────────────────────┘
```

#### C. Hotelier Routes (hotelierRoutes.js)

**Purpose**: Define API endpoints

```
POST   /api/hotelier/orders/:orderId/accept
       └─► Calls acceptOrder() → Stops beep 🔊

POST   /api/hotelier/orders/:orderId/reject
       └─► Calls rejectOrder() → Stops beep 🔊

PATCH  /api/hotelier/orders/:orderId/status
       └─► Calls updateOrderStatus()
```

---

## 🔄 Complete Flow: Guest Places Order → Hotelier Gets Notification with Beep

### Timeline & Step-by-Step Execution:

```
┌─────────────────────────────────────────────────────────────────┐
│                COMPLETE NOTIFICATION FLOW                        │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────┐              ┌──────────────────┐
│   GUEST SIDE     │              │   BACKEND        │
└──────────────────┘              └──────────────────┘

T=0s: Place Order
│
├─► Guest clicks "Place Order"
│   Order data: {
│     items: [Water x2, Tea x1],
│     total: ₹122,
│     roomNumber: "201"
│   }
│
├─► HTTP POST /api/guest/orders
│   │
│   └──► Backend receives order
│        ├─► Validates order
│        ├─► Saves to MongoDB: Order collection
│        ├─► Creates Billing record
│        │
│        ├─► Socket.io Emission:
│        │   Event: "new_order_placed"
│        │   Emits to: `hotel_${hotelId}_orders` room
│        │   Payload: {
│        │     order: {...},
│        │     notification: {
│        │       sound: "continuous_beep",
│        │       beepFrequency: 800Hz,
│        │       beepVolume: 50%
│        │     }
│        │   }
│        │
│        └──► Return 200 OK

T=0.5s: Hotelier Device Receives Notification
│
├─► Hotelier app connected via Socket.io
│   Listening on: "new_order_placed" event
│
├─► Event received:
│   ├─► Update React state: setCurrentNotification(data.order)
│   │
│   └─► Trigger beep sound:
│        ├─► NotificationSoundService.startBeep()
│        ├─► Initialize Web Audio API
│        ├─► Create oscillator (sine wave, 800Hz)
│        ├─► Connect to speakers
│        │
│        └─► setInterval() every 1000ms:
│             1. playBeep() [500ms tone]
│             2. Wait 500ms (silence)
│             3. Repeat...

T=1s: Beep Starts 🔊
│
├─► Beep sound heard: BEEP... silence... BEEP... silence...
│   (Repeats every 1 second continuously)
│
├─► UI Updates:
│   ├─► OrderNotification component renders
│   ├─► Shows: Room 201, Order #ORD-xxx
│   ├─► Shows: Items ordered, Total amount
│   ├─► Displays: Items list, Prices
│   │
│   ├─► Animation: Pulsing red border (beeping animation)
│   ├─► Beep indicator: "🔊 Beeping..." with pulse animation
│   │
│   └─► Action Buttons:
│        • ✅ ACCEPT ORDER (Beep Stops)
│        • ❌ REJECT ORDER (Beep Stops)

T=5s: Hotelier Action - OPTION A: ACCEPT ORDER
│
├─► Hotelier clicks [✅ ACCEPT ORDER] button
│   │
│   ├─► Frontend Handler: handleAccept()
│   │   │
│   │   ├─► STOP BEEP IMMEDIATELY:
│   │   │   notificationSoundService.stopBeep()
│   │   │   └─► oscillator.stop()
│   │   │   └─► Disconnect audio nodes
│   │   │   └─► Clear interval
│   │   │   └─► BEEP SOUND STOPS ✅
│   │   │
│   │   ├─► Clear notification UI:
│   │   │   setCurrentNotification(null)
│   │   │
│   │   └─► Emit Socket event:
│   │       Event: "accept_order"
│   │       Payload: {
│   │         orderId, orderNumber,
│   │         hotelId, guestId
│   │       }
│   │
│   └─► HTTP POST /api/hotelier/orders/:orderId/accept
│        │
│        └──► Backend Handler: acceptOrder()
│             ├─► Find order by ID
│             │
│             ├─► Update database:
│             │   Order.status = "confirmed"
│             │   Order.statusHistory.push({
│             │     status: "confirmed",
│             │     timestamp: now
│             │   })
│             │
│             ├─► Emit Socket events:
│             │   │
│             │   ├─► To hoteliers:
│             │   │   Event: "order_accepted"
│             │   │   Payload: { stopBeep: true }
│             │   │   (Update dashboard, remove from pending)
│             │   │
│             │   └─► To guest:
│             │       Event: "order_status_updated"
│             │       Payload: {
│             │         status: "confirmed",
│             │         message: "Order accepted!",
│             │         icon: "✅"
│             │       }
│             │
│             └─► Return 200 OK

T=5.5s: Results of Acceptance
│
├─► Hotelier Device:
│   ├─► Beep sound stopped ✅ (No more sound)
│   ├─► Notification popup removed
│   ├─► Order moved to "Confirmed" section
│   └─► Kitchen notified to start preparing
│
└─► Guest Device:
    ├─► Notification: "✅ Order accepted!"
    ├─► Status changed to "CONFIRMED"
    ├─► Timer started (Est. 30 minutes)
    └─► Ready to receive updates

═══════════════════════════════════════════════════════════════

T=5s: Hotelier Action - OPTION B: REJECT ORDER
│
├─► Hotelier clicks [❌ REJECT ORDER] button
│   │
│   ├─► Frontend Handler: handleReject()
│   │   │
│   │   ├─► STOP BEEP IMMEDIATELY:
│   │   │   notificationSoundService.stopBeep()
│   │   │   └─► BEEP SOUND STOPS ✅
│   │   │
│   │   ├─► Prompt for rejection reason:
│   │   │   "Why are you rejecting?"
│   │   │   Options: Out of stock / Kitchen full / Other
│   │   │
│   │   ├─► Clear notification UI
│   │   │
│   │   └─► Emit Socket event: "reject_order"
│   │
│   └─► HTTP POST /api/hotelier/orders/:orderId/reject
│        │
│        └──► Backend Handler: rejectOrder()
│             ├─► Find order by ID
│             ├─► Update: status = "rejected"
│             ├─► Add: rejectionReason = "Out of stock"
│             │
│             ├─► Refund money in Billing:
│             │   (Remove from pending amount)
│             │
│             ├─► Emit Socket events:
│             │   │
│             │   ├─► To hoteliers:
│             │   │   Event: "order_rejected"
│             │   │   Payload: { stopBeep: true }
│             │   │
│             │   └─► To guest:
│             │       Event: "order_status_updated"
│             │       Payload: {
│             │         status: "rejected",
│             │         reason: "Out of stock",
│             │         message: "Order rejected: Out of stock",
│             │         icon: "❌"
│             │       }
│             │
│             └─► Return 200 OK

T=5.5s: Results of Rejection
│
├─► Hotelier Device:
│   ├─► Beep stopped ✅
│   ├─► Notification removed
│   └─► Order marked as "Rejected"
│
└─► Guest Device:
    ├─► Notification: "❌ Order rejected!"
    ├─► Reason shown: "Out of stock"
    ├─► Money refunded to wallet
    └─► Can place new order
```

---

## 💾 Database Updates

### Order Collection:

```json
Before Order Placed:
{}

After Guest Places Order:
{
  _id: ObjectId,
  orderNumber: "ORD-1707988200000-1",
  hotelId: ObjectId,
  guestId: ObjectId,
  roomNumber: "201",
  items: [
    { itemName: "Water Bottle", quantity: 2, subtotal: 60 },
    { itemName: "Tea", quantity: 1, subtotal: 40 }
  ],
  status: "pending",
  totalAmount: 122,
  createdAt: "2026-02-15T10:35:00Z",
  statusHistory: [
    { status: "pending", timestamp: "2026-02-15T10:35:00Z", note: "Order placed" }
  ]
}

After Accept:
{
  ...
  status: "confirmed",
  statusHistory: [
    { status: "pending", timestamp: "...", note: "Order placed" },
    { status: "confirmed", timestamp: "2026-02-15T10:35:05Z", note: "Accepted" }
  ]
}

After Reject:
{
  ...
  status: "rejected",
  rejectionReason: "Out of stock",
  statusHistory: [
    { status: "pending", timestamp: "...", note: "Order placed" },
    { status: "rejected", timestamp: "2026-02-15T10:35:10Z", note: "Rejected - Out of stock" }
  ]
}
```

---

## 🎵 Sound Mechanics Deep Dive

### How the Beep Sound Works:

```javascript
// 1. Audio Context Initialization
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// 2. Oscillator (Wave Generator)
const oscillator = audioContext.createOscillator();
oscillator.type = "sine"; // Sine wave = smooth tone
oscillator.frequency.value = 800; // 800 Hz frequency

// 3. Gain Node (Volume Control)
const gainNode = audioContext.createGain();
gainNode.gain.value = 0.5; // 50% volume

// 4. Connect the Audio Graph
oscillator.connect(gainNode);
gainNode.connect(audioContext.destination); // Connect to speakers

// 5. Play Beep (500ms tone)
const currentTime = audioContext.currentTime;
oscillator.start(currentTime);
oscillator.stop(currentTime + 0.5); // Stop after 500ms

// 6. Repeat Beep
setInterval(() => {
  // Create new oscillator (can't reuse)
  const osc2 = audioContext.createOscillator();
  osc2.type = "sine";
  osc2.frequency.value = 800;

  const gain2 = audioContext.createGain();
  gain2.gain.value = 0.5;

  osc2.connect(gain2);
  gain2.connect(audioContext.destination);

  osc2.start(audioContext.currentTime);
  osc2.stop(audioContext.currentTime + 0.5);
}, 1000); // Repeat every 1 second
```

### Sound Properties:

- **Type**: Sine wave (smooth tone, not harsh)
- **Frequency**: 800Hz (common alert tone)
- **Duration**: 500ms per beep
- **Interval**: 1000ms (1 beep per second)
- **Volume**: 50% (configurable)
- **Pattern**: BEEP (500ms) → SILENCE (500ms) → Repeat

### Browser Compatibility:

- Chrome: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support (with webkit prefix)
- Edge: ✅ Full support

---

## 🛑 Stopping the Beep

The beep can only be stopped when:

1. ✅ Hotelier clicks **ACCEPT** button
2. ✅ Hotelier clicks **REJECT** button
3. ✅ Page/app is closed/reloaded
4. ✅ Socket disconnects

```javascript
// Stop Beep Method
stopBeep() {
  this.isPlaying = false;

  // Clear the interval
  clearInterval(this.beepIntervalId);

  // Stop the oscillator
  if (this.oscillator) {
    this.oscillator.stop();
    this.oscillator.disconnect();
  }

  // Disconnect gain node
  if (this.gainNode) {
    this.gainNode.disconnect();
  }

  console.log("✅ Beep stopped");
}
```

---

## 📊 Real-Time Flow Diagram

```
Guest App              Backend Server              Hotelier App
    │                       │                          │
    │ 1. Place Order        │                          │
    ├──────────────────────►│                          │
    │                       │ 2. Save to DB            │
    │                       ├─► MongoDB               │
    │                       │                          │
    │                       │ 3. Emit Socket Event     │
    │                       │ "new_order_placed"       │
    │                       ├──────────────────────► 4. Receive Event
    │                       │                          ├─► Show Notification
    │                       │                          ├─► Start Beep 🔊
    │                       │                          │   BEEP... BEEP... BEEP...
    │                       │                          │   (Every 1 second)
    │                       │                          │
    │ 5. Notification: "Order placed"                 │
    │◄──────────────────────┤                          │
    │                       │                          │
    │                       │                         6. Hotelier clicks ACCEPT
    │                       │   7. Emit: accept_order │
    │                       │◄──────────────────────  │
    │                       │                          │ 8. Stop Beep ✅
    │                       │ 9. Update DB            │
    │                       ├─► status = confirmed   │
    │                       │                          │
    │                       │ 10. Emit to Guest       │
    │                       │                          │
    │ 11. Status: CONFIRMED │                          │
    │◄──────────────────────┤                          │
    │                       │ 12. Update Guest        │
    │                       ├───────────────────────► │
    │                       │                          │
```

---

## 🎓 Interview Explanation Points

**"How does the beep notification work?"**

"When a guest places an order, our backend saves it to the database and immediately sends a Socket.io event to all hoteliers connected to that hotel. On the hotelier's device, we start a continuous beep sound using the Web Audio API. This generates an 800Hz sine wave tone that plays for 500 milliseconds, then repeats every 1 second.

The key part is that the beep is **continuous** - it won't stop until the hotelier actually clicks either the **Accept** or **Reject** button. This ensures hoteliers cannot miss orders because the sound keeps playing until they take action.

When they click Accept or Reject, we:

1. Stop the beep sound immediately (disconnect the oscillator)
2. Update the order status in the database
3. Emit Socket events to notify the guest about the decision
4. Remove the notification popup

This real-time system ensures orders are never missed and creates a physical feedback loop that demands attention."

---

## 🧪 Testing the Feature

### Manual Testing Steps:

1. **Open Hotelier Portal**
   - Login as hotelier
   - Portal connects via Socket.io

2. **Place Order as Guest**
   - Open guest app in another tab
   - Scan QR code
   - Add items and place order

3. **Verify Notification**
   - Hotelier receives popup notification
   - Beep sound starts playing continuously
   - Sound repeats every 1 second

4. **Test Accept Flow**
   - Click [ACCEPT] button
   - Verify beep stops immediately
   - Verify order status -> CONFIRMED
   - Verify guest gets notification

5. **Test Reject Flow**
   - Place another order
   - Click [REJECT] button
   - Select rejection reason
   - Verify beep stops
   - Verify order -> REJECTED
   - Verify guest gets notification with reason

---

## 🚀 Performance Considerations

1. **Audio Context Cleanup**: Always disconnect audio nodes to prevent memory leaks
2. **CPU Usage**: Sine wave generation is lightweight, minimal impact
3. **Network**: Socket.io events are small (< 1KB)
4. **Scaling**: Each hotelier gets their own Socket connection for isolated notifications
5. **Volume**: Configurable to respect user preferences

---

## ✅ Feature Checklist

- ✅ Real-time notification displayed on hotelier device
- ✅ Continuous beep sound starts automatically
- ✅ Beep frequency: 800Hz, Duration: 500ms, Interval: 1 second
- ✅ Beep stops **ONLY** when Accept or Reject is clicked
- ✅ Guest receives confirmation in real-time
- ✅ Order status updated in database
- ✅ All devices stay synchronized
- ✅ No beep sound after device refresh (unless order still pending)
- ✅ Browser compatibility tested

---

Now you have a complete understanding of how the real-time notification system with continuous beep sound works! 🎉
