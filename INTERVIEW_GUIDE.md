# 🏨 Hotel Room Service Management App - Complete Interview Guide

## 📋 Project Overview

This is a **MERN Stack** full-stack application designed to manage hotel room service operations. It connects three main stakeholders:
- **Guests** (staying in hotel rooms)
- **Hoteliers** (hotel staff managing orders)
- **Admins** (system administrators)

---

## 🎯 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     HOTEL SERVICE APP SYSTEM ARCHITECTURE        │
└─────────────────────────────────────────────────────────────────┘

                           Internet/Network
                                  │
                ┌─────────────────┼─────────────────┐
                │                 │                 │
           ┌─────────┐       ┌──────────┐     ┌──────────┐
           │  Guest  │       │ Hotelier │     │  Admin   │
           │   App   │       │ Portal   │     │ Panel    │
           │(React)  │       │(React)   │     │(React)   │
           └────┬────┘       └────┬─────┘     └────┬─────┘
                │                 │                 │
                └─────────────────┼─────────────────┘
                                  │
                        ┌─────────────────┐
                        │  Socket.io      │
                        │  (Real-time)    │
                        └────────┬────────┘
                                 │
                      ┌──────────────────────┐
                      │  Express.js Server  │
                      │  (Node.js Backend)  │
                      └────────┬────────────┘
                               │
                      ┌────────────────────┐
                      │   MongoDB Database │
                      │   (Data Storage)   │
                      └────────────────────┘
```

---

## 👥 Three User Roles & Complete Flow

### 1️⃣ **GUEST FLOW** - Room Service Ordering

#### Step-by-Step Process:

```
┌─────────────────────────────────────────────────────────────────┐
│                    GUEST USER JOURNEY                            │
└─────────────────────────────────────────────────────────────────┘

1. ROOM ENTRY
   └─► Guest scans QR code in hotel room
   └─► QR contains: Hotel ID + Secret Code
   └─► Frontend captures QR data

2. ACCOUNT CREATION
   └─► Enter Mobile Number: +91-9876543210
   └─► System checks if mobile exists
   └─► If new: Send OTP via SMS
   └─► If exists: Prompt login

3. OTP VERIFICATION
   └─► Guest receives 6-digit OTP (expires in 5 min)
   └─► Enter OTP in app
   └─► Backend validates OTP
   └─► Account created with: Room Number + Mobile + Role: "guest"

4. MENU BROWSING
   └─► Guest sees hotel menu items
   └─► Menu fetched from: Hotel → Menu Collection
   └─► Shows: Item name, price, image, prep time, rating
   └─► Filter by category: Beverages, Snacks, Meals

5. ORDER PLACEMENT
   └─► Guest adds items to cart: Water Bottle (₹30 x2), Tea (₹40 x1)
   └─► Subtotal calculated: ₹100
   └─► Service charge added: ₹10 (10%)
   └─► Tax added: ₹12 (12%)
   └─► Final Total: ₹122
   └─► Guest clicks "Place Order"

6. REAL-TIME NOTIFICATION TO HOTELIER
   └─► Socket.io emits: "new_order_placed" event
   └─► Hotelier receives notification with beep sound
   └─► Continuous beep plays until order accepted/rejected
   └─► Order appears in Hotelier's dashboard (Status: PENDING)

7. ORDER TRACKING
   └─► Guest sees "My Orders" section
   └─► Displays order status in real-time:
       • PENDING: Waiting for hotelier approval
       • CONFIRMED: Order accepted
       • PREPARING: Kitchen is preparing food
       • READY: Item ready for delivery
       • DELIVERED: Guest received item
   └─► Estimated time: 30 minutes

8. PAYMENT AT DELIVERY
   └─► Hotelier delivers item to room
   └─► Guest pays from room wallet (deducted from total bill)
   └─► Or pays with cash (added to pending checkout bill)

9. CHECKOUT
   └─► Guest initiates checkout
   └─► Total Bill shown: All orders + charges
   └─► Payment options: Wallet / Cash / Card
   └─► Billing record created
   └─► Room wallet reset to ₹0
```

#### Database Collections for Guest:
```json
User (Guest) {
  _id: ObjectId,
  name: "John Doe",
  mobileNumber: "+91-9876543210",
  role: "guest",
  roomNumber: "201",
  hotelId: ObjectId,
  isVerified: true,
  createdAt: "2026-02-15T10:30:00Z"
}

Order {
  orderNumber: "ORD-1707988200000-1",
  hotelId: ObjectId,
  guestId: ObjectId,
  roomNumber: "201",
  items: [
    { itemName: "Water Bottle", quantity: 2, price: 30, subtotal: 60 },
    { itemName: "Tea", quantity: 1, price: 40, subtotal: 40 }
  ],
  subtotal: 100,
  serviceCharge: 10,
  tax: 12,
  totalAmount: 122,
  status: "pending",
  createdAt: "2026-02-15T10:35:00Z"
}

Billing {
  hotelId: ObjectId,
  guestId: ObjectId,
  roomNumber: "201",
  lineItems: [
    { orderNumber: "ORD-1707988200000-1", amount: 122 }
  ],
  totalAmount: 122,
  paidAmount: 0,
  pendingAmount: 122,
  status: "active"
}
```

---

### 2️⃣ **HOTELIER FLOW** - Order Management & Fulfillment

#### Step-by-Step Process:

```
┌─────────────────────────────────────────────────────────────────┐
│                    HOTELIER USER JOURNEY                         │
└─────────────────────────────────────────────────────────────────┘

1. HOTELIER LOGIN
   └─► Admin creates hotelier account with credentials
   └─► Mobile Number: +91-9888776655
   └─► Password: secure_password
   └─► Role: "hotelier"
   └─► Linked to: Hotel ID

2. HOTELIER DASHBOARD
   └─► Shows real-time order stats:
       • Total pending orders
       • Total confirmed orders
       • Revenue this shift
       • Avg order value

3. MENU MANAGEMENT (Before Service Hours)
   └─► Click "Edit Menu"
   └─► Add/Update items:
       Item: {
         name: "Premium Tea",
         category: "Beverages",
         price: 40,
         description: "Masala tea with premium blend",
         preparationTime: 5 minutes,
         isVegetarian: true,
         image: "tea.jpg"
       }
   └─► Save changes
   └─► Menu instantly available to guests

4. 🔔 REAL-TIME ORDER NOTIFICATION (NEW FEATURE!)
   ┌──────────────────────────────────────────────────────────┐
   │ CONTINUOUS BEEP SOUND NOTIFICATION SYSTEM               │
   │                                                          │
   │ When Guest Places Order:                               │
   │ ├─► Order saved to database                            │
   │ ├─► Socket.io emits "new_order_placed" event          │
   │ ├─► Hotelier receives notification                     │
   │ ├─► 🔊 BEEP SOUND STARTS (Continuous)                 │
   │ ├─► Alert popup shows:                                 │
   │ │   "Room 201 - Order for ₹122"                        │
   │ │   "Items: Water Bottle x2, Tea x1"                   │
   │ │   [ACCEPT BUTTON] [REJECT BUTTON]                    │
   │ │                                                       │
   │ └─► BEEP STOPS ONLY WHEN:                              │
   │     • Hotelier clicks ACCEPT, OR                        │
   │     • Hotelier clicks REJECT                           │
   │                                                          │
   │ Beep Sound Implementation:                              │
   │ ├─► Web Audio API generates sine wave beep              │
   │ ├─► Frequency: 800Hz, Duration: 500ms                  │
   │ ├─► Interval: Repeats every 1 second                   │
   │ └─► Volume: 50% (configurable)                         │
   └──────────────────────────────────────────────────────────┘

5. ORDER ACCEPTANCE FLOW
   └─► Hotelier sees new order notification with beep 🔊
   └─► Hotelier clicks [ACCEPT] button
   └─► BEEP SOUND STOPS ✅
   └─► Order status changes: PENDING → CONFIRMED
   └─► Kitchen staff gets task to prepare
   └─► Guest receives push notification: "Order confirmed"
   └─► Timer starts on guest app (30 min estimated)

6. ORDER REJECTION FLOW
   └─► Hotelier clicks [REJECT] button
   └─► BEEP SOUND STOPS ✅
   └─► Popup asks: "Reason for rejection?"
   └─► Options: Out of stock / Kitchen full / Technical issue
   └─► Order status: PENDING → REJECTED
   └─► Money refunded to guest wallet
   └─► Guest receives notification: "Order rejected - Reason: Out of stock"
   └─► Guest can place new order

7. ORDER PREPARATION TRACKING
   Status Flow:
   ├─► CONFIRMED (Order accepted, sent to kitchen)
   ├─► PREPARING (Kitchen is preparing the item)
   ├─► READY (Item ready for room delivery)
   └─► DELIVERED (Delivered to guest room, payment taken)

8. HOTELIER ANALYTICS
   └─► Dashboard shows:
       • 45 orders today
       • ₹15,000 total revenue
       • Avg order value: ₹333
       • Peak time: 12:00 PM - 1:00 PM
       • Top ordered items: Tea, Coffee, Snacks
```

#### Database Collections for Hotelier:
```json
User (Hotelier) {
  _id: ObjectId,
  name: "Rajesh Kumar",
  mobileNumber: "+91-9888776655",
  password: "hashed_password",
  role: "hotelier",
  hotelId: ObjectId,
  isVerified: true,
  isActive: true
}

Hotel {
  _id: ObjectId,
  name: "Grand Hotel Delhi",
  founder: ObjectId,
  totalRooms: 100,
  address: { city: "Delhi", state: "Delhi" },
  settings: {
    serviceCharge: 10,
    taxRate: 12,
    autoAcceptOrders: false
  }
}

Menu {
  hotelId: ObjectId,
  items: [
    {
      name: "Tea",
      category: "Beverages",
      price: 40,
      isAvailable: true,
      preparationTime: 5
    }
  ]
}

Order {
  orderNumber: "ORD-1707988200000-1",
  status: "confirmed",
  notificationSent: true,
  statusHistory: [
    { status: "pending", timestamp: "...", note: "Order placed" },
    { status: "confirmed", timestamp: "...", note: "Accepted by hotelier" }
  ]
}
```

---

### 3️⃣ **ADMIN FLOW** - System Management

#### Step-by-Step Process:

```
┌─────────────────────────────────────────────────────────────────┐
│                    ADMIN USER JOURNEY                            │
└─────────────────────────────────────────────────────────────────┘

1. ADMIN LOGIN
   └─► Credentials: admin@system.com / admin_password
   └─► Role: "admin"
   └─► Access to system-wide data

2. DASHBOARD
   └─► System Analytics:
       • Total hotels: 25
       • Total active guests: 450
       • Total orders today: 2,150
       • Total revenue: ₹5,75,000
       • System uptime: 99.8%

3. HOTELIER MANAGEMENT
   └─► View all hoteliers
   └─► Add new hotel:
       Hotel Name: "Grand Palace Mumbai"
       Founder: Assign hotelier account
       Total Rooms: 150
       City: Mumbai
   └─► Verify/Activate hotelier accounts
   └─► Deactivate hotels if needed

4. GUEST MONITORING
   └─► View all active guest sessions
   └─► Guest details: Name, Room, Mobile, Check-in time
   └─► Current status: Browsing menu / Placed order / Checked out

5. ORDER MONITORING
   └─► Real-time order tracking across all hotels
   └─► Filter by: Hotel / Status / Date
   └─► Identify bottlenecks or issues
   └─► View payment status

6. SYSTEM CONFIGURATION
   └─► Global settings:
       • Default service charge: 10%
       • Tax rate: 12%
       • OTP expiry: 5 minutes
       • Order preparation timeout: 45 minutes
   └─► Email templates, SMS configuration
   └─► API key management

7. REPORTS & ANALYTICS
   └─► Revenue reports (daily/weekly/monthly)
   └─► Hotel performance metrics
   └─► Guest satisfaction scores
   └─► Guest checkout and billing reports
```

#### Database Collections for Admin:
```json
User (Admin) {
  role: "admin",
  email: "admin@system.com"
}

Hotel (Multiple) {
  _id: ObjectId,
  name: "Various Hotels",
  founder: ObjectId
}
```

---

## 🔄 COMPLETE DATA FLOW WITH SOCKET.IO

### Real-Time Communication Sequence:

```
GUEST APP (React)          SOCKET.IO SERVER (Node.js)        HOTELIER PORTAL (React)
    │                              │                                  │
    │  1. Guest places order       │                                  │
    ├──────────────────────────►   │                                  │
    │                              │  2. Save to MongoDB               │
    │                              ├──► Database (Order Created)       │
    │                              │                                  │
    │                              │  3. Emit "new_order_placed"     │
    │                              ├──────────────────────────────►   │
    │                              │                                  │ 4. Show notification popup
    │                              │                                  │    🔊 BEEP SOUND STARTS
    │                              │                                  │ 5. Hotelier sees: Room 201
    │                              │                                  │    Items + Price
    │                              │                                  │
    │                              │   6. Hotelier clicks ACCEPT      │
    │                              │◄────────────────────────────────│
    │                              │                                  │ 7. BEEP STOPS ✅
    │                              │  8. Update order status
    │                              ├──► Database (CONFIRMED)          │
    │                              │                                  │
    │  9. Emit "order_confirmed"   │                                  │
    │◄──────────────────────────── ├──────────────────────────────►   │
    │                              │                                  │ 10. Update hotelier UI
    │ 11. Show "Order Confirmed"   │                                  │     Remove notification
    │     Start delivery timer     │                                  │
```

---

## 💾 Database Schema Summary

### 5 Main Collections:

```
1. User Collection
   ├─ Admin: role = "admin"
   ├─ Hotelier: role = "hotelier" + hotelId
   └─ Guest: role = "guest" + roomNumber + hotelId

2. Hotel Collection
   ├─ Hotel details
   ├─ Founder (Hotelier reference)
   └─ Settings (charges, tax rates)

3. Menu Collection
   ├─ Hotel's menu items
   ├─ Each item: name, price, category, image, prep time
   └─ Availability status

4. Order Collection
   ├─ Order details with guest info
   ├─ Items ordered (name, quantity, price)
   ├─ Status: pending → confirmed → preparing → ready → delivered
   ├─ Payment details
   └─ Status history timeline

5. Billing Collection
   ├─ Guest's bill for entire stay
   ├─ All orders as line items
   ├─ Total amount and pending amount
   ├─ Payment history
   └─ Status: active → settled

6. OTP Collection (Auto-expires)
   ├─ Temporary OTP records
   ├─ Mobile number
   ├─ Verification status
   └─ Expires after 5 minutes (TTL index)
```

---

## 🛠️ Technology Breakdown

### Frontend (React.js)
```
Guest App:
├─ QR Scanner: Scan hotel QR
├─ Auth: OTP verification
├─ Menu: Browse items, add to cart
├─ Orders: Real-time order tracking
├─ Billing: View pending amount
└─ Notifications: Socket.io guest notifications

Hotelier Portal:
├─ Menu Manager: Add/Edit items
├─ Dashboard: Real-time orders + stats
├─ Notification System: BEEP SOUND 🔊
├─ Order Management: Accept/Reject
└─ Analytics: Revenue, order trends

Admin Panel:
├─ Hotel Management: Add/Edit hoteliers
├─ Guest Monitoring: View active guests
├─ Order Tracking: System-wide orders
└─ Analytics: Revenue reports
```

### Backend (Node.js + Express.js)
```
API Routes:
├─ /api/auth: Login, Register, OTP
├─ /api/hotelier: Menu, Orders management
├─ /api/guest: Menu view, Orders, Billing
└─ /api/admin: Dashboard, Analytics

Real-Time Events (Socket.io):
├─ "new_order_placed": Order placed by guest
├─ "order_confirmed": Hotelier accepted order
├─ "order_rejected": Hotelier rejected order
├─ "order_status_update": Status changed (ready, delivered)
└─ "notification_sound": Trigger beep on hotelier device
```

### Database (MongoDB)
```
6 Collections:
├─ User (3 roles: admin, hotelier, guest)
├─ Hotel
├─ Menu
├─ Order
├─ Billing
└─ OTP (auto-expires)
```

---

## 🎯 Key Features Explained

### 1. QR Code Entry System
- Guest scans QR code from room wall
- QR contains: Hotel ID + Secret code
- Automatically fills hotel info on frontend
- Prevents unauthorized access

### 2. OTP Verification
- SMS sent to mobile number
- 6-digit OTP, 5-minute expiry
- Auto-delete from DB after expiry (TTL index)
- Max 3 attempts, then cooldown

### 3. 🔊 REAL-TIME BEEP NOTIFICATION (NEW!)
```
JavaScript Web Audio API:
├─ Generate sine wave at 800Hz
├─ Duration: 500ms
├─ Interval: Every 1 second (repeating)
├─ Volume: 50% (adjustable)
└─ Stops only on Accept/Reject action
```

When guest places order:
1. Socket event emitted
2. Hotelier device receives notification
3. Beep sound starts automatically
4. Notification popup displays order details
5. Hotelier must click Accept/Reject
6. Only then does beep stop

### 4. Real-Time Order Tracking
- Guest sees live status updates
- Socket.io synchronizes data instantly
- Timeline of status changes
- Estimated delivery time

### 5. Automated Billing
- Automatic calculation from orders
- Service charge + Tax added
- Pending amount shown at checkout
- Payment history tracked

---

## 📈 Complete Order Lifecycle

```
┌─────────────────────────────────────────────────────────┐
│            ORDER LIFECYCLE FLOW                           │
└─────────────────────────────────────────────────────────┘

START: Guest places order
  │
  ├─► Status: PENDING
  ├─► Order saved to DB
  ├─► Socket emits "new_order_placed"
  │
  ├─► Hotelier gets notification with BEEP 🔊
  │   │
  │   ├─► Hotelier clicks ACCEPT
  │   │   └─► BEEP STOPS ✅
  │   │   └─► Status: CONFIRMED
  │   │   └─► Kitchen gets task
  │   │
  │   └─► OR Hotelier clicks REJECT
  │       └─► BEEP STOPS ✅
  │       └─► Status: REJECTED
  │       └─► Money refunded
  │       └─► Guest gets notification
  │
  ├─► Status: PREPARING (Kitchen working)
  │   └─► Estimated time displayed to guest
  │
  ├─► Status: READY (Item prepared)
  │   └─► Notification to guest: "Item ready"
  │   └─► Hotelier marks for delivery
  │
  ├─► Status: DELIVERED
  │   └─► Guest receives item
  │   └─► Payment deducted or added to pending bill
  │
  ├─► Billing updated
  │   └─► Subtotal + Service Charge + Tax calculated
  │   └─► Pending amount shown to guest
  │
  └─► At checkout: Guest pays and bill settled

END: Order complete, Billing closed
```

---

## 🔐 Security Features

1. **JWT Authentication**: Secure token-based login
2. **Role-Based Access**: admin, hotelier, guest - different permissions
3. **OTP Verification**: Two-factor security for guests
4. **Password Hashing**: bcrypt with 10-round salt
5. **HTTPS Ready**: Production-ready SSL certificate support
6. **Rate Limiting**: Prevent spam/brute force attacks
7. **Helmet.js**: HTTP headers security
8. **Input Validation**: Express-validator on all routes

---

## 📱 API Endpoints Summary

### Authentication
```
POST   /api/auth/register           - Create account (guest/hotelier)
POST   /api/auth/login              - Login with credentials
POST   /api/auth/send-otp           - Send OTP to mobile
POST   /api/auth/verify-otp         - Verify OTP code
POST   /api/auth/refresh-token      - Get new JWT token
```

### Hotelier
```
GET    /api/hotelier/menu           - Get hotel's menu
POST   /api/hotelier/menu           - Create/Update menu items
GET    /api/hotelier/orders         - Get all pending orders
PATCH  /api/hotelier/orders/:id/accept   - Accept order (BEEP STOPS)
PATCH  /api/hotelier/orders/:id/reject   - Reject order (BEEP STOPS)
GET    /api/hotelier/analytics      - Revenue & stats
```

### Guest
```
GET    /api/guest/menu              - Browse hotel menu
POST   /api/guest/orders            - Place new order
GET    /api/guest/orders            - My orders
GET    /api/guest/billing           - Current bill
POST   /api/guest/checkout          - Complete payment
```

### Admin
```
GET    /api/admin/dashboard         - System stats
GET    /api/admin/hoteliers         - All hoteliers
POST   /api/admin/hoteliers         - Add new hotelier
GET    /api/admin/guests            - Active guests
GET    /api/admin/analytics         - Revenue reports
```

---

## 🚀 Unique Selling Points

1. ✅ **Real-time Notifications with Continuous Beep Sound**
   - Hotelier cannot miss orders
   - Beep only stops on acceptance/rejection
   - Improves order response time

2. ✅ **QR Code Based Access**
   - Secure room entry without passwords
   - Prevents unauthorized account creation
   - Simple user experience

3. ✅ **Automated Billing System**
   - No manual calculation needed
   - Service charges & tax auto-calculated
   - Clear pending amount visibility

4. ✅ **Real-Time Order Tracking**
   - Guest sees live status updates
   - Transparent order timeline
   - Estimated delivery times

5. ✅ **Multi-Role System**
   - Admin: System management
   - Hotelier: Order management & menu
   - Guest: Easy ordering
   - All connected in real-time

---

## 💡 Interview Talking Points

### "Walk me through the complete flow:"

**Guest Perspective:**
"A guest arrives in hotel room 201. They scan the QR code on the wall. The app loads the hotel menu. They browse items - let's say they want water (₹30 x2) and tea (₹40). They add to cart, order amount becomes ₹122 with charges. They click 'Place Order'. Instantly, the hotelier receives a notification with a continuous beeping sound that keeps beeping until they accept or reject."

**Hotelier Perspective:**
"The hotelier is managing orders. When guest places order, a notification pops up showing 'Room 201 - Water x2, Tea x1 = ₹122'. The 🔊 beep sound starts continuously. The hotelier clicks ACCEPT button. The beep immediately stops ✅. The order status changes to CONFIRMED and is sent to kitchen. Guest gets real-time notification."

**Admin Perspective:**
"I can see all 25 hotels' orders on dashboard. Real-time analytics showing 2,150 orders with ₹5,75,000 revenue today. I can drill down into any hotel, see guest details, payment status, and troubleshoot issues."

**Technical Perspective:**
"Frontend (React) sends order data to backend (Node.js). Backend saves to MongoDB. Socket.io emits 'new_order_placed' event to hotelier. Hotelier app triggers Web Audio API to generate 800Hz beep sound. When hotelier clicks accept, Socket emits accept event, backend updates DB, and frontend stops beep sound. Real-time updates via Socket.io keep all clients in sync."

---

## 🎓 You Now Know:

✅ Complete system architecture
✅ All three user flows (Guest, Hotelier, Admin)
✅ Database schema and relationships
✅ Real-time notification with beep sound system
✅ Order lifecycle and status management
✅ Billing and payment flow
✅ Security implementation
✅ Technology stack choices and why
✅ Key differentiators and features
✅ API structure and endpoints

Good luck with your interview! 🚀
