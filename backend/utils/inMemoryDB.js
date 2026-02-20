/**
 * In-Memory User Database (Temporary for testing)
 * This stores users in memory instead of MongoDB
 * Perfect for testing before setting up actual database
 */

const bcrypt = require("bcryptjs");

class InMemoryUserDB {
  constructor() {
    this.users = [];
    this.orders = [];
    this.menuItems = [];
    this.bills = [];
    this.initializeDefaultAdminSync();
    this.initializeDefaultMenu();
  }

  // Initialize with default admin account (SYNCHRONOUS)
  initializeDefaultAdminSync() {
    try {
      // Check if admin already exists
      const existingAdmin = this.users.find(u => u.role === "admin");
      
      if (!existingAdmin) {
        const hashedPassword = require('bcryptjs').hashSync("admin123", 10);
        const admin = {
          _id: "admin_" + Date.now().toString(),
          name: "Administrator",
          email: "admin@hotel.com",
          mobileNumber: "9999999999",
          password: hashedPassword,
          role: "admin",
          isVerified: true,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.users.push(admin);
        console.log("✅ [DB] Default admin account created!");
        console.log("📝 Admin Credentials:");
        console.log("   Mobile: 9999999999");
        console.log("   Password: admin123");
      }
    } catch (error) {
      console.error("❌ [DB] Error initializing admin:", error.message);
    }
  }

  // Initialize default menu items
  initializeDefaultMenu() {
    this.menuItems = [
      { id: "1", hotelId: "default_hotel", name: 'Water Bottle', category: 'Beverages', price: 50, available: true },
      { id: "2", hotelId: "default_hotel", name: 'Coffee', category: 'Beverages', price: 100, available: true },
      { id: "3", hotelId: "default_hotel", name: 'Burger', category: 'Meals', price: 200, available: true },
      { id: "4", hotelId: "default_hotel", name: 'Pizza', category: 'Meals', price: 300, available: true },
      { id: "5", hotelId: "default_hotel", name: 'Samosa', category: 'Snacks', price: 40, available: true },
      { id: "6", hotelId: "default_hotel", name: 'Biryani', category: 'Meals', price: 250, available: true },
    ];
    console.log(`✅ [DB] Default menu initialized with ${this.menuItems.length} items`);
  }

  // Find user by any query criteria
  async findOne(query) {
    console.log(`[DB] Searching for user with query:`, query);
    const result = this.users.find(user => {
      return Object.keys(query).every(key => user[key] === query[key]);
    });
    console.log(`[DB] Search result:`, result ? `Found user ${result.name}` : 'User not found');
    console.log(`[DB] Total users in DB: ${this.users.length}`);
    return result;
  }

  // Find user by ID
  async findById(id) {
    return this.users.find(user => user._id === id);
  }

  // Create new user
  async create(userData) {
    const newUser = {
      _id: Date.now().toString(),
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.push(newUser);
    console.log(`[DB] User created. Total users in DB: ${this.users.length}`);
    return newUser;
  }

  // Save/Update user
  async save(user) {
    const index = this.users.findIndex(u => u._id === user._id);
    if (index !== -1) {
      this.users[index] = { ...this.users[index], ...user };
    }
    return user;
  }

  // Check if user exists
  async exists(query) {
    return this.users.some(user => 
      user.mobileNumber === query.mobileNumber
    );
  }

  // Get all users
  async find(query = {}) {
    if (Object.keys(query).length === 0) {
      return this.users;
    }
    return this.users.filter(user => {
      return Object.keys(query).every(key => user[key] === query[key]);
    });
  }

  // ==================== ORDER METHODS ====================
  createOrder(orderData) {
    const newOrder = {
      _id: Date.now().toString(),
      ...orderData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.orders.push(newOrder);
    console.log(`[DB] Order created: ${newOrder.orderNumber}`);
    return newOrder;
  }

  getOrderById(orderId) {
    return this.orders.find(o => o._id === orderId);
  }

  getOrderByNumber(orderNumber) {
    return this.orders.find(o => o.orderNumber === orderNumber);
  }

  getAllOrders(query = {}) {
    if (Object.keys(query).length === 0) {
      return this.orders;
    }
    return this.orders.filter(order => {
      return Object.keys(query).every(key => order[key] === query[key]);
    });
  }

  updateOrder(orderId, updates) {
    const index = this.orders.findIndex(o => o._id === orderId);
    if (index !== -1) {
      this.orders[index] = { ...this.orders[index], ...updates, updatedAt: new Date() };
      return this.orders[index];
    }
    return null;
  }

  // ==================== MENU METHODS ====================
  getMenuByHotel(hotelId) {
    return this.menuItems.filter(item => item.hotelId === hotelId);
  }

  createMenuItem(menuItem) {
    const newItem = {
      id: Date.now().toString(),
      ...menuItem,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.menuItems.push(newItem);
    console.log(`[DB] Menu item created: ${newItem.name}`);
    return newItem;
  }

  updateMenuItem(itemId, updates) {
    const index = this.menuItems.findIndex(m => m.id === itemId);
    if (index !== -1) {
      this.menuItems[index] = { ...this.menuItems[index], ...updates, updatedAt: new Date() };
      return this.menuItems[index];
    }
    return null;
  }

  deleteMenuItem(itemId) {
    const index = this.menuItems.findIndex(m => m.id === itemId);
    if (index !== -1) {
      this.menuItems.splice(index, 1);
      return true;
    }
    return false;
  }

  // ==================== BILLING METHODS ====================
  createBill(billData) {
    const newBill = {
      _id: Date.now().toString(),
      ...billData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.bills.push(newBill);
    console.log(`[DB] Bill created for ${billData.guestId}`);
    return newBill;
  }

  getBillByGuest(guestId) {
    return this.bills.find(b => b.guestId === guestId && b.paymentStatus !== "completed");
  }

  updateBill(billId, updates) {
    const index = this.bills.findIndex(b => b._id === billId);
    if (index !== -1) {
      this.bills[index] = { ...this.bills[index], ...updates, updatedAt: new Date() };
      return this.bills[index];
    }
    return null;
  }

  getAllBills(query = {}) {
    if (Object.keys(query).length === 0) {
      return this.bills;
    }
    return this.bills.filter(bill => {
      return Object.keys(query).every(key => bill[key] === query[key]);
    });
  }
}

module.exports = new InMemoryUserDB();
