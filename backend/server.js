require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const http = require("http");
const socketIo = require("socket.io");
const connectDB = require("./config/database");

// Import routes
const authRoutes = require("./routes/authRoutes");
const hoteliierRoutes = require("./routes/hotelierRoutes");
const guestRoutes = require("./routes/guestRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Import socket handlers
const orderSocketHandler = require("./services/websocket");

// Import InMemory DB (singleton instance)
const inMemoryDB = require("./utils/inMemoryDB");

// Import database service
const databaseService = require("./utils/databaseService");

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: true, // Allow all origins in development
    methods: ['GET', 'POST', 'PATCH'],
    credentials: true
  },
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Connect to MongoDB
connectDB();

// Initialize database (create admin, etc)
const initializeDatabase = async () => {
  try {
    // Wait a bit for MongoDB to connect
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Create default admin in MongoDB
    await databaseService.initializeDefaultAdmin();
    
    console.log("✅ [SERVER] Database initialization complete");
  } catch (error) {
    console.error("⚠️  [SERVER] Database initialization warning:", error.message);
  }
};

// Call database initialization
initializeDatabase();

// Store io instance and inMemoryDB in app for access in controllers
app.set("io", io);
app.set("inMemoryDB", inMemoryDB);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/hotelier", hoteliierRoutes);
app.use("/api/guest", guestRoutes);
app.use("/api/admin", adminRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.json({ message: "Hotel Service API is running" });
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK", timestamp: new Date() });
});

// DEBUG: Check in-memory database
app.get("/debug/users", (req, res) => {
  const db = req.app.get("inMemoryDB");
  const users = db.users || [];
  res.json({
    message: "All users in memory database",
    count: users.length,
    users: users.map(u => ({
      _id: u._id,
      name: u.name,
      mobileNumber: u.mobileNumber,
      role: u.role,
      isActive: u.isActive,
      passwordHash: u.password ? u.password.substring(0, 20) + "..." : null
    }))
  });
});

// DEBUG: Check orders
app.get("/debug/orders", (req, res) => {
  const db = req.app.get("inMemoryDB");
  const orders = db.orders || [];
  res.json({
    message: "All orders in memory database",
    count: orders.length,
    orders: orders.map(o => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      guestId: o.guestId,
      roomNumber: o.roomNumber,
      totalAmount: o.totalAmount,
      status: o.status,
      createdAt: o.createdAt,
    }))
  });
});

// 404 Not Found
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// WebSocket connection
io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);
  orderSocketHandler(socket, io);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 5005;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM signal received: closing HTTP server");
  server.close(() => {
    console.log("HTTP server closed");
    process.exit(0);
  });
});

module.exports = { app, server, io };
