# Hotel Room Service Management App

A comprehensive MERN stack application for hotel room service management, featuring an admin panel, hotelier portal, and guest mobile app.

## Features

### 👨‍💼 Admin Panel

- Manage hoteliers and their accounts
- View all active guests and orders
- Dashboard with order analytics
- System configuration and settings

### 🏨 Hotelier Portal

- Add and update room service menu
- Real-time order notifications with beep sound
- Accept or reject orders
- View order history and revenue
- Manage pricing and availability

### 👥 Guest App

- QR code scanning for room entry
- OTP verification for security
- Browse hotel menu
- Place and track orders
- View pending bills
- Digital wallet management

### 📦 Order Management

- Real-time order tracking
- Order status updates (Pending → Confirmed → Delivered)
- Push notifications
- Order history and receipts

### 💳 Billing & Payments

- Automated billing calculation
- Payment processing at checkout
- Wallet management
- Transaction history

## Tech Stack

### Backend

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB
- **Real-time**: Socket.io
- **Authentication**: JWT + OTP
- **Notifications**: Firebase Cloud Messaging

### Frontend

- **Framework**: React.js
- **State Management**: Redux/Context API
- **UI Library**: Material-UI / Tailwind CSS
- **Real-time**: Socket.io Client
- **QR Scanner**: react-qr-reader

## Project Structure

```
hotl2/
├── backend/
│   ├── config/          # Database and configuration
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Authentication, validation
│   ├── models/          # MongoDB schemas
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Helper functions
│   ├── .env             # Environment variables
│   ├── server.js        # Entry point
│   └── package.json
│
├── frontend/
│   ├── public/          # Static files
│   ├── src/
│   │   ├── admin/       # Admin panel screens
│   │   ├── hotelier/    # Hotelier portal screens
│   │   ├── guest/       # Guest app screens
│   │   ├── components/  # Reusable components
│   │   ├── context/     # Context providers
│   │   ├── services/    # API services
│   │   ├── utils/       # Utility functions
│   │   ├── App.js
│   │   └── index.js
│   ├── .env             # Environment variables
│   └── package.json
│
└── docs/                # Documentation

```

## Installation & Setup

### Prerequisites

- Node.js v14+
- MongoDB (local or Atlas)
- Git

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Configure your environment variables
npm start
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Configure your environment variables
npm start
```

## API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-otp` - OTP verification
- `POST /api/auth/refresh-token` - Refresh JWT token

### Hotelier Endpoints

- `GET /api/hotelier/menu` - Get hotel menu
- `POST /api/hotelier/menu` - Create/Update menu
- `GET /api/hotelier/orders` - Get all orders
- `PATCH /api/hotelier/orders/:id` - Accept/Reject order

### Guest Endpoints

- `GET /api/guest/menu` - Browse menu
- `POST /api/guest/orders` - Place order
- `GET /api/guest/orders` - My orders
- `GET /api/guest/billing` - View pending bill
- `POST /api/guest/checkout` - Complete payment

### Admin Endpoints

- `GET /api/admin/dashboard` - Dashboard data
- `GET /api/admin/hoteliers` - Manage hoteliers
- `GET /api/admin/guests` - View active guests

## Environment Variables

### Backend (.env)

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hotel_service
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE=7d
FIREBASE_PROJECT_ID=your_firebase_project
FIREBASE_PRIVATE_KEY=your_firebase_key
OTP_EXPIRY=5
```

### Frontend (.env)

```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

## Running the Application

### Development Mode

```bash
# Terminal 1: Backend
cd backend && npm start

# Terminal 2: Frontend
cd frontend && npm start
```

### Production Build

```bash
# Backend
npm run build
npm start

# Frontend
npm run build
# Serve static files from backend/public
```

## Features Demo

### Guest Flow

1. Guest scans QR code from hotel room
2. Creates account with room number & mobile number
3. Receives OTP verification
4. Browses hotel menu
5. Places order
6. Receives order confirmation

### Hotelier Flow

1. Order notification with beep sound
2. View order details
3. Accept or reject order
4. Order status updates automatically
5. Complete order when delivered

### Admin Flow

1. Dashboard with real-time analytics
2. Manage hoteliers and staff
3. Monitor active guests
4. View system reports

## Security

- JWT-based authentication
- OTP verification for guest registration
- Role-based access control (Admin, Hotelier, Guest)
- Encrypted password storage
- HTTPS ready
- Rate limiting on API endpoints

## Real-time Features

- Socket.io for real-time notifications
- Order status updates
- Chat between guest and hotelier (optional)
- Live order tracking

## Contributing

1. Create a feature branch
2. Commit your changes
3. Push to the branch
4. Create a Pull Request

## License

MIT License

## Support

For issues and questions, please create an issue on GitHub.

---

**Version**: 1.0.0
**Last Updated**: February 2026
