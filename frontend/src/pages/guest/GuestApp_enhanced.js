import React, { useState, useEffect } from 'react';
import './GuestApp.css';
import axios from 'axios';
import io from 'socket.io-client';
import { API_BASE_URL, SOCKET_URL } from '../../config/config';

function GuestApp({ onLogout }) {
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bill, setBill] = useState(null);
  const [activeTab, setActiveTab] = useState('menu');
  const [socket, setSocket] = useState(null);
  const [guestId, setGuestId] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [totalBill, setTotalBill] = useState(0);

  const token = localStorage.getItem('token');
  const role = localStorage.getItem('userRole');

  // Extract guestId from token or use a session-based ID
  useEffect(() => {
    const id = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setGuestId(id);
    localStorage.setItem('guestId', id);
  }, []);

  useEffect(() => {
    if (!guestId) return;
    
    fetchMenuItems();
    fetchBill();
    
    // Connect to Socket.io
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    console.log('[GUEST] Socket connecting...');

    newSocket.on('connect', () => {
      console.log('[GUEST] Socket connected:', newSocket.id);
    });

    // Listen for order status updates from hotelier
    newSocket.on(`order_status_${guestId}`, (data) => {
      console.log('[GUEST] Order status updated:', data);
      setOrders(prev => prev.map(order => 
        order._id === data.orderId || order._id === data.order?._id || order.orderNumber === data.orderNumber
          ? { ...order, status: data.status, statusHistory: data.order?.statusHistory }
          : order
      ));
    });

    newSocket.on('order_status_update', (data) => {
      console.log('[GUEST] Order status update received:', data);
      setOrders(prev => prev.map(order => 
        order._id === data.orderId ? { ...order, status: data.status } : order
      ));
    });

    newSocket.on('error', (error) => {
      console.error('[GUEST] Socket error:', error);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [guestId]);

  const fetchMenuItems = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/guest/menu`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setMenuItems(response.data || []);
    } catch (error) {
      console.error('Failed to fetch menu:', error);
      setMenuItems([
        { id: 1, name: 'Water Bottle', category: 'Beverages', price: 50 },
        { id: 2, name: 'Coffee', category: 'Beverages', price: 100 },
        { id: 3, name: 'Burger', category: 'Meals', price: 200 },
        { id: 4, name: 'Pizza', category: 'Meals', price: 300 },
        { id: 5, name: 'Samosa', category: 'Snacks', price: 40 },
        { id: 6, name: 'Biryani', category: 'Meals', price: 250 },
      ]);
    }
  };

  const fetchBill = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/guest/billing`, {
        headers: {
          'x-guest-id': guestId,
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.data.success && response.data.bill) {
        setBill(response.data.bill);
      }
    } catch (error) {
      console.error('[GUEST] Error fetching bill:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/guest/orders`, {
        headers: {
          'x-guest-id': guestId,
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.data.success && response.data.orders) {
        setOrders(response.data.orders);
        const total = response.data.orders
          .filter(o => o.status !== 'delivered' && o.status !== 'rejected')
          .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        setTotalBill(total);
      }
    } catch (error) {
      console.error('[GUEST] Error fetching orders:', error);
    }
  };

  useEffect(() => {
    if (activeTab === 'orders' && guestId) {
      fetchOrders();
    }
  }, [activeTab, guestId]);

  const addToCart = (item) => {
    const existingItem = cart.find(c => c.id === item.id);
    if (existingItem) {
      setCart(cart.map(c =>
        c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
      ));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
    } else {
      setCart(cart.map(item =>
        item.id === itemId ? { ...item, quantity } : item
      ));
    }
  };

  const placeOrder = async () => {
    try {
      if (!guestId) {
        alert('Session ID not found. Please refresh the page.');
        return;
      }

      console.log('[GUEST] Placing order with items:', cart);
      const totalAmount = Math.round(cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) * 1.05);
      
      const response = await axios.post(`${API_BASE_URL}/guest/orders`, {
        items: cart,
        totalAmount: totalAmount,
        guestId: guestId,
        roomNumber: '201', // Default room for demo
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('[GUEST] Order response:', response.data);
      if (response.data.success) {
        const newOrder = response.data.order;
        setOrders([...orders, newOrder]);
        setTotalBill(prev => prev + newOrder.totalAmount);
        setCart([]);
        alert('Order placed successfully! Hotelier will receive notification...');
        setActiveTab('orders');
      }
    } catch (error) {
      console.error('[GUEST] Failed to place order:', error);
      alert('Failed to place order: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleCheckout = async () => {
    try {
      const response = await axios.post(`${API_BASE_URL}/guest/checkout`, {
        billId: bill?._id,
        paymentMethod: paymentMethod,
        totalAmount: totalBill,
        guestId: guestId,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        alert('Payment successful! Thank you for your order.');
        setShowCheckout(false);
        setTotalBill(0);
        setOrders(orders.map(o => 
          o.status !== 'delivered' && o.status !== 'rejected'
            ? { ...o, paymentStatus: 'completed' }
            : o
        ));
        await fetchBill();
      }
    } catch (error) {
      console.error('[GUEST] Checkout error:', error);
      alert('Payment failed: ' + (error.response?.data?.message || error.message));
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartTax = cartTotal * 0.05;
  const cartGrandTotal = cartTotal + cartTax;

  const getOrderStatusBadge = (status) => {
    const colors = {
      pending: '#ff9800',
      confirmed: '#2196F3',
      preparing: '#9C27B0',
      ready: '#4CAF50',
      delivered: '#4CAF50',
      rejected: '#f44336',
    };
    const icons = {
      pending: '⏳',
      confirmed: '✅',
      preparing: '👨‍🍳',
      ready: '🎉',
      delivered: '✓',
      rejected: '❌',
    };
    return { color: colors[status] || '#999', icon: icons[status] || '?' };
  };

  return (
    <div className="guest-app">
      <div className="guest-header">
        <h1>🏨 Room Service</h1>
        <div className="header-right">
          {totalBill > 0 && (
            <div className="pending-amount" style={{
              backgroundColor: '#ff9800',
              color: 'white',
              padding: '10px 15px',
              borderRadius: '4px',
              marginRight: '15px',
            }}>
              Pending Bill: <strong>₹{totalBill}</strong>
            </div>
          )}
          <button className="logout-btn" onClick={onLogout}>Logout</button>
        </div>
      </div>

      <div className="guest-tabs">
        <button 
          className={`tab-btn ${activeTab === 'menu' ? 'active' : ''}`}
          onClick={() => setActiveTab('menu')}
        >
          📋 Menu
        </button>
        <button 
          className={`tab-btn ${activeTab === 'cart' ? 'active' : ''}`}
          onClick={() => setActiveTab('cart')}
        >
          🛒 Cart ({cart.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          📦 My Orders ({orders.length})
        </button>
        {totalBill > 0 && (
          <button 
            className={`tab-btn ${activeTab === 'billing' ? 'active' : ''}`}
            onClick={() => setActiveTab('billing')}
            style={{ backgroundColor: '#ff9800', color: 'white' }}
          >
            💳 Billing (₹{totalBill})
          </button>
        )}
      </div>

      <div className="guest-content">
        {activeTab === 'menu' && (
          <div className="menu-section">
            <h2>📋 Browse Menu</h2>
            <div className="menu-grid">
              {menuItems.length === 0 ? (
                <div className="empty-state">Loading menu...</div>
              ) : (
                menuItems.map(item => (
                  <div key={item.id} className="menu-card">
                    <h3>{item.name}</h3>
                    <p className="category">{item.category}</p>
                    <p className="price">₹{item.price}</p>
                    <button 
                      className="btn-add-to-cart"
                      onClick={() => addToCart(item)}
                    >
                      + Add to Cart
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'cart' && (
          <div className="cart-section">
            <h2>🛒 Your Cart</h2>
            {cart.length === 0 ? (
              <div className="empty-state">Your cart is empty</div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => (
                    <div key={item.id} className="cart-item" style={{padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '4px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div className="item-info">
                        <h4 style={{margin: '0 0 5px 0'}}>{item.name}</h4>
                        <p style={{margin: '0', color: '#666'}}>₹{item.price} each</p>
                      </div>
                      <div className="item-quantity" style={{display: 'flex', gap: '5px', alignItems: 'center'}}>
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)} style={{padding: '5px 10px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer'}}>-</button>
                        <input 
                          type="number" 
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.id, parseInt(e.target.value))}
                          style={{width: '50px', padding: '5px', border: '1px solid #ddd', borderRadius: '4px', textAlign: 'center'}}
                        />
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)} style={{padding: '5px 10px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer'}}>+</button>
                      </div>
                      <div className="item-total" style={{fontWeight: 'bold', minWidth: '80px', textAlign: 'right'}}>
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </div>
                      <button 
                        className="btn-remove"
                        onClick={() => removeFromCart(item.id)}
                        style={{padding: '5px 10px', backgroundColor: '#f44336', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer'}}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary" style={{backgroundColor: '#f9f9f9', padding: '20px', borderRadius: '8px', marginTop: '20px'}}>
                  <h3>Order Summary</h3>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '10px'}}>
                    <span>Subtotal:</span>
                    <span>₹{cartTotal.toFixed(2)}</span>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid #ddd'}}>
                    <span>Tax (5%):</span>
                    <span>₹{cartTax.toFixed(2)}</span>
                  </div>
                  <h4 style={{display: 'flex', justifyContent: 'space-between', fontSize: '18px', color: '#2196F3'}}>
                    <span>Total:</span>
                    <span>₹{cartGrandTotal.toFixed(2)}</span>
                  </h4>
                  <button className="btn-place-order" onClick={placeOrder} style={{width: '100%', padding: '15px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold', marginTop: '15px'}}>
                    Place Order
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="orders-section">
            <h2>📦 My Orders</h2>
            {orders.length === 0 ? (
              <div className="empty-state">No orders yet</div>
            ) : (
              <div className="orders-list">
                {orders.map(order => {
                  const badge = getOrderStatusBadge(order.status);
                  return (
                    <div key={order._id} className={`order-card ${order.status}`} style={{borderLeft: `4px solid ${badge.color}`, padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '4px', marginBottom: '15px'}}>
                      <div className="order-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px'}}>
                        <h3 style={{margin: '0'}}>Order #{order.orderNumber}</h3>
                        <span style={{backgroundColor: badge.color, color: 'white', padding: '8px 12px', borderRadius: '4px', fontWeight: 'bold'}}>
                          {badge.icon} {order.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="order-details" style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '10px'}}>
                        <p><strong>Amount:</strong> ₹{order.totalAmount?.toFixed(2) || 0}</p>
                        <p><strong>Items:</strong> {order.items?.length || 0}</p>
                        <p><strong>Ordered:</strong> {new Date(order.createdAt).toLocaleTimeString()}</p>
                        <p><strong>Est. Time:</strong> {order.estimatedDeliveryTime} mins</p>
                      </div>
                      {order.items && order.items.length > 0 && (
                        <div className="order-items" style={{backgroundColor: 'white', padding: '10px', borderRadius: '4px', marginBottom: '10px'}}>
                          <strong style={{fontSize: '12px', display: 'block', marginBottom: '5px'}}>Items:</strong>
                          {order.items.map((item, idx) => (
                            <div key={idx} style={{fontSize: '12px', color: '#666', marginLeft: '10px'}}>
                              • {item.name || item.itemName} x{item.quantity}
                            </div>
                          ))}
                        </div>
                      )}
                      {order.statusHistory && order.statusHistory.length > 1 && (
                        <div className="status-timeline" style={{fontSize: '11px', color: '#999', paddingTop: '10px', borderTop: '1px solid #ddd'}}>
                          {order.statusHistory.map((hist, idx) => (
                            <div key={idx} style={{marginBottom: '3px'}}>
                              {new Date(hist.timestamp).toLocaleTimeString()} - {hist.status}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="billing-section" style={{maxWidth: '600px', margin: '0 auto'}}>
            <h2>💳 Billing & Payment</h2>
            {showCheckout ? (
              <div style={{backgroundColor: '#f5f5f5', padding: '20px', borderRadius: '8px'}}>
                <h3>Complete Your Payment</h3>
                <div style={{backgroundColor: 'white', padding: '15px', borderRadius: '4px', marginBottom: '15px'}}>
                  <p style={{margin: '10px 0'}}><strong>Total Amount:</strong> <span style={{fontSize: '24px', color: '#2196F3'}}>₹{totalBill}</span></p>
                  <p style={{margin: '10px 0', color: '#666'}}>Payment method</p>
                  <div style={{marginBottom: '15px'}}>
                    {['wallet', 'cash', 'card'].map(method => (
                      <label key={method} style={{display: 'flex', alignItems: 'center', marginBottom: '10px', cursor: 'pointer'}}>
                        <input
                          type="radio"
                          name="payment"
                          value={method}
                          checked={paymentMethod === method}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          style={{marginRight: '10px'}}
                        />
                        <span style={{textTransform: 'capitalize'}}>{method === 'wallet' ? '💳 Wallet' : method === 'cash' ? '💵 Cash' : '🏦 Card'}</span>
                      </label>
                    ))}
                  </div>
                  <button 
                    onClick={handleCheckout}
                    style={{
                      width: '100%',
                      padding: '12px',
                      backgroundColor: '#4CAF50',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '16px',
                      marginBottom: '10px'
                    }}
                  >
                    Confirm Payment (₹{totalBill})
                  </button>
                  <button 
                    onClick={() => setShowCheckout(false)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      backgroundColor: '#999',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div style={{backgroundColor: '#f5f5f5', padding: '20px', borderRadius: '8px'}}>
                <div style={{backgroundColor: 'white', padding: '20px', borderRadius: '4px', marginBottom: '15px'}}>
                  <h2 style={{color: '#2196F3', margin: '0 0 15px 0'}}>₹{totalBill}</h2>
                  <p style={{margin: '10px 0', color: '#666'}}>You have pending orders. Selected payment method: <strong style={{textTransform: 'capitalize'}}>{paymentMethod}</strong></p>
                </div>
                <button 
                  onClick={() => setShowCheckout(true)}
                  style={{
                    width: '100%',
                    padding: '15px',
                    backgroundColor: '#4CAF50',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '16px'
                  }}
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default GuestApp;
