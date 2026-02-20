/**
 * Database Service
 * Bridges MongoDB with the in-memory DB pattern
 * Provides persistent data storage
 */

const User = require('../models/User');
const Order = require('../models/Order');
const Hotel = require('../models/Hotel');
const Menu = require('../models/Menu');
const Billing = require('../models/Billing');
const bcrypt = require('bcryptjs');

class DatabaseService {
  /**
   * User Operations
   */
  async createUser(userData) {
    try {
      const user = new User(userData);
      await user.save();
      console.log(`[DB] User created: ${user.mobileNumber}`);
      return user;
    } catch (error) {
      console.error('[DB] Error creating user:', error.message);
      throw error;
    }
  }

  async findUserByMobileAndRole(mobileNumber, role) {
    try {
      const user = await User.findOne({ mobileNumber, role });
      if (user) {
        console.log(`[DB] User found: ${mobileNumber}`);
      }
      return user;
    } catch (error) {
      console.error('[DB] Error finding user:', error.message);
      return null;
    }
  }

  async findUserById(userId) {
    try {
      return await User.findById(userId);
    } catch (error) {
      console.error('[DB] Error finding user by ID:', error.message);
      return null;
    }
  }

  async getAllUsers(filter = {}) {
    try {
      return await User.find(filter).select('-password');
    } catch (error) {
      console.error('[DB] Error getting users:', error.message);
      return [];
    }
  }

  /**
   * Order Operations
   */
  async createOrder(orderData) {
    try {
      const order = new Order(orderData);
      await order.save();
      console.log(`[DB] Order created: ${order.orderNumber}`);
      return order;
    } catch (error) {
      console.error('[DB] Error creating order:', error.message);
      throw error;
    }
  }

  async getOrderById(orderId) {
    try {
      return await Order.findById(orderId);
    } catch (error) {
      console.error('[DB] Error finding order:', error.message);
      return null;
    }
  }

  async updateOrder(orderId, updateData) {
    try {
      const order = await Order.findByIdAndUpdate(
        orderId,
        { ...updateData, updatedAt: new Date() },
        { new: true }
      );
      console.log(`[DB] Order updated: ${orderId}`);
      return order;
    } catch (error) {
      console.error('[DB] Error updating order:', error.message);
      throw error;
    }
  }

  async getAllOrders(filter = {}) {
    try {
      return await Order.find(filter).sort({ createdAt: -1 });
    } catch (error) {
      console.error('[DB] Error getting orders:', error.message);
      return [];
    }
  }

  async getOrdersByGuestId(guestId) {
    try {
      return await Order.find({ guestId }).sort({ createdAt: -1 });
    } catch (error) {
      console.error('[DB] Error getting guest orders:', error.message);
      return [];
    }
  }

  /**
   * Menu Operations
   */
  async createMenuItems(items) {
    try {
      for (let item of items) {
        const existingItem = await Menu.findOne({ name: item.name, hotelId: item.hotelId });
        if (!existingItem) {
          const menuItem = new Menu(item);
          await menuItem.save();
        }
      }
      console.log(`[DB] Menu items initialized`);
    } catch (error) {
      console.error('[DB] Error creating menu items:', error.message);
    }
  }

  async getMenuItems(hotelId = 'default_hotel') {
    try {
      return await Menu.find({ hotelId });
    } catch (error) {
      console.error('[DB] Error getting menu:', error.message);
      return [];
    }
  }

  async addMenuItem(itemData) {
    try {
      const item = new Menu(itemData);
      await item.save();
      console.log(`[DB] Menu item added: ${item.name}`);
      return item;
    } catch (error) {
      console.error('[DB] Error adding menu item:', error.message);
      throw error;
    }
  }

  /**
   * Billing Operations
   */
  async createBilling(billingData) {
    try {
      const billing = new Billing(billingData);
      await billing.save();
      console.log(`[DB] Billing created for guest: ${billingData.guestId}`);
      return billing;
    } catch (error) {
      console.error('[DB] Error creating billing:', error.message);
      throw error;
    }
  }

  async getBillingByGuestId(guestId) {
    try {
      return await Billing.findOne({ guestId });
    } catch (error) {
      console.error('[DB] Error getting billing:', error.message);
      return null;
    }
  }

  /**
   * Initialize Default Admin
   */
  async initializeDefaultAdmin() {
    try {
      const existingAdmin = await User.findOne({ role: 'admin', mobileNumber: '9999999999' });
      
      if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        const admin = new User({
          name: 'Administrator',
          email: 'admin@hotel.com',
          mobileNumber: '9999999999',
          password: hashedPassword,
          role: 'admin',
          isVerified: true,
          isActive: true,
        });
        await admin.save();
        console.log('✅ [DB] Default admin account created in MongoDB!');
        console.log('📝 Admin Credentials:');
        console.log('   Mobile: 9999999999');
        console.log('   Password: admin123');
      }
    } catch (error) {
      console.error('[DB] Error initializing admin:', error.message);
    }
  }
}

module.exports = new DatabaseService();
