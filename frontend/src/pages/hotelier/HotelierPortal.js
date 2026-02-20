import React, { useState, useEffect, useRef } from 'react';
import './HotelierPortal.css';
import io from 'socket.io-client';import { API_BASE_URL, SOCKET_URL } from '../../config/config';
function HotelierPortal({ onLogout }) {
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activeTab, setActiveTab] = useState('orders');
  const [socket, setSocket] = useState(null);
  const [notification, setNotification] = useState(null);
  const [isBeeping, setIsBeeping] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [menuForm, setMenuForm] = useState({ name: '', category: '', price: '', available: true });
  
  // Use refs to track beeping state across renders
  const beepIntervalRef = useRef(null);
  const audioContextRef = useRef(null);
  const oscillatorsRef = useRef([]);

  // Fetch menu and analytics on mount
  useEffect(() => {
    fetchMenu();
    fetchAnalytics();
    const analyticsInterval = setInterval(fetchAnalytics, 30000); // Refresh every 30 seconds
    return () => clearInterval(analyticsInterval);
  }, []);

  // Socket.io setup
  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    console.log('[HOTELIER] Socket connected:', newSocket.id);

    newSocket.on('new_order_placed', (orderData) => {
      const order = orderData.order || orderData;
      setOrders(prev => [order, ...prev]);
      setNotification(order);
      startContinuousBeep();
    });

    newSocket.on('order_accepted', (data) => {
      stopBeep();
      setNotification(null);
    });

    newSocket.on('order_rejected', (data) => {
      stopBeep();
      setNotification(null);
    });

    return () => {
      stopBeep();
      newSocket.disconnect();
    };
  }, []);

  const fetchMenu = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/hotelier/menu`);
      const data = await response.json();
      setMenuItems(data.menu || []);
    } catch (error) {
      console.error('[HOTELIER] Error fetching menu:', error);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/hotelier/analytics`);
      const data = await response.json();
      if (data.success) {
        setAnalytics(data.analytics);
      }
    } catch (error) {
      console.error('[HOTELIER] Error fetching analytics:', error);
    }
  };

  const startContinuousBeep = () => {
    try {
      console.log('[AUDIO] Starting continuous beep...');
      
      // Ensure previous beep is completely stopped
      stopBeep();
      
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      setIsBeeping(true);

      const playBeep = () => {
        try {
          if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            return;
          }
          
          const osc = audioContextRef.current.createOscillator();
          const gain = audioContextRef.current.createGain();

          osc.connect(gain);
          gain.connect(audioContextRef.current.destination);

          osc.frequency.value = 800;
          osc.type = 'sine';
          
          gain.gain.setValueAtTime(0.3, audioContextRef.current.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.5);

          osc.start(audioContextRef.current.currentTime);
          osc.stop(audioContextRef.current.currentTime + 0.5);
          
          oscillatorsRef.current.push(osc);
        } catch (error) {
          console.error('[AUDIO] Error playing beep:', error.message);
        }
      };

      playBeep();
      
      // Use a ref to track if beeping should continue (not state)
      const shouldBeepRef = { value: true };
      
      const interval = setInterval(() => {
        if (shouldBeepRef.value) {
          playBeep();
        }
      }, 1000);

      beepIntervalRef.current = { interval, shouldBeepRef };
      console.log('[AUDIO] Beep started successfully');
    } catch (error) {
      console.error('[AUDIO] Error starting beep:', error);
    }
  };

  const stopBeep = () => {
    try {
      console.log('[AUDIO] Stopping beep...');
      
      // Stop the interval immediately
      if (beepIntervalRef.current && beepIntervalRef.current.interval) {
        clearInterval(beepIntervalRef.current.interval);
      }
      
      // Set the flag to false so any pending beeps stop
      if (beepIntervalRef.current && beepIntervalRef.current.shouldBeepRef) {
        beepIntervalRef.current.shouldBeepRef.value = false;
      }
      
      beepIntervalRef.current = null;
      
      // Stop all active oscillators
      oscillatorsRef.current.forEach((osc) => {
        try {
          osc.stop();
        } catch (e) {
          // Already stopped
        }
      });
      oscillatorsRef.current = [];
      
      // Close audio context
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close();
        } catch (e) {
          // Already closed
        }
      }
      audioContextRef.current = null;
      setIsBeeping(false);
      console.log('[AUDIO] Beep stopped successfully');
    } catch (error) {
      console.error('[AUDIO] Error stopping beep:', error);
    }
  };

  useEffect(() => {
    return () => {
      stopBeep();
    };
  }, []);

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      console.log('[HOTELIER] Updating order status:', orderId, 'to', newStatus);
      const response = await fetch(`${API_BASE_URL}/hotelier/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, note: `Status updated to ${newStatus}` }),
      });
      
      const data = await response.json();
      console.log('[HOTELIER] Response from server:', data);
      
      if (data.success) {
        console.log('[HOTELIER] Order updated successfully, updating local state');
        setOrders(prev => prev.map(o => o._id === orderId ? data.order : o));
      } else {
        console.error('[HOTELIER] Server returned success: false', data);
      }
    } catch (error) {
      console.error('[HOTELIER] Error updating order status:', error);
    }
  };

  const handleAcceptOrder = (order) => {
    console.log('[HOTELIER] Accepting order:', order._id);
    stopBeep();
    setNotification(null);
    handleUpdateOrderStatus(order._id, 'confirmed');
  };

  const handleRejectOrder = (order) => {
    console.log('[HOTELIER] Rejecting order:', order._id);
    stopBeep();
    setNotification(null);
    handleUpdateOrderStatus(order._id, 'rejected');
  };

  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    if (!menuForm.name || !menuForm.category || !menuForm.price) {
      alert('Please fill all fields');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/hotelier/menu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menuForm.name,
          category: menuForm.category,
          price: parseFloat(menuForm.price),
          available: menuForm.available,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setMenuItems([...menuItems, data.item]);
        setMenuForm({ name: '', category: '', price: '', available: true });
        setShowAddMenu(false);
      }
    } catch (error) {
      console.error('[HOTELIER] Error adding menu item:', error);
    }
  };

  const handleDeleteMenuItem = async (itemId) => {
    if (!window.confirm('Delete this menu item?')) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/hotelier/menu/${itemId}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      if (data.success) {
        setMenuItems(menuItems.filter(item => item.id !== itemId));
      }
    } catch (error) {
      console.error('[HOTELIER] Error deleting menu item:', error);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const response = await fetch(`${API_BASE_URL}/hotelier/menu/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ available: !item.available }),
      });

      const data = await response.json();
      if (data.success) {
        setMenuItems(menuItems.map(m => m.id === item.id ? data.item : m));
      }
    } catch (error) {
      console.error('[HOTELIER] Error updating menu item:', error);
    }
  };

  const getOrderStatusColor = (status) => {
    const colors = {
      pending: '#ff9800',
      confirmed: '#2196F3',
      preparing: '#9C27B0',
      ready: '#4CAF50',
      delivered: '#4CAF50',
      rejected: '#f44336',
    };
    return colors[status] || '#999';
  };

  return (
    <div className="hotelier-portal">
      {/* NOTIFICATION POPUP */}
      {notification && (
        <div className={`notification-popup ${isBeeping ? 'beeping' : ''}`} style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: '#fff',
          border: isBeeping ? '3px solid #ff0000' : '2px solid #2196F3',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          zIndex: 1000,
          minWidth: '350px',
          animation: isBeeping ? 'pulse 0.5s infinite' : 'none',
        }}>
          <div style={{ marginBottom: '15px' }}>
            <h3 style={{ color: '#d32f2f', margin: '0 0 10px 0' }}>🔊 NEW ORDER ALERT {isBeeping ? '📢' : ''}</h3>
            <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Order:</strong> {notification.orderNumber}</p>
            <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Room:</strong> {notification.roomNumber}</p>
            <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Amount:</strong> ₹{notification.totalAmount?.toFixed(2) || 0}</p>
            {notification.items && notification.items.length > 0 && (
              <div style={{ margin: '10px 0', fontSize: '13px' }}>
                <strong>Items:</strong>
                {notification.items.map((item, idx) => (
                  <div key={idx} style={{ marginLeft: '10px' }}>- {item.name || item.itemName} x{item.quantity}</div>
                ))}
              </div>
            )}
            {isBeeping && <p style={{ color: '#ff0000', fontWeight: 'bold', margin: '10px 0 0 0' }}>🔔 BEEPING... Click Accept or Reject</p>}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => handleAcceptOrder(notification)} style={{flex: 1, padding: '10px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold'}}>✓ ACCEPT</button>
            <button onClick={() => handleRejectOrder(notification)} style={{flex: 1, padding: '10px', backgroundColor: '#f44336', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold'}}>✗ REJECT</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
      `}</style>

      <div className="hotelier-header">
        <h1>🏨 Hotelier Portal</h1>
        <button className="logout-btn" onClick={onLogout}>Logout</button>
      </div>

      <div className="hotelier-tabs">
        <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>📦 Orders ({orders.length})</button>
        <button className={`tab-btn ${activeTab === 'menu' ? 'active' : ''}`} onClick={() => setActiveTab('menu')}>📋 Menu ({menuItems.length})</button>
        <button className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>📊 Reports</button>
      </div>

      <div className="hotelier-content">
        {activeTab === 'orders' && (
          <div className="orders-section">
            <h2>📦 Order Management</h2>
            {orders.length === 0 ? (
              <div className="empty-state">No orders yet</div>
            ) : (
              <div className="orders-list">
                {orders.map(order => (
                  <div key={order._id} className={`order-card ${order.status}`} style={{ borderLeft: `4px solid ${getOrderStatusColor(order.status)}` }}>
                    <div className="order-header">
                      <h3>Order #{order.orderNumber}</h3>
                      <span className={`order-status`} style={{ backgroundColor: getOrderStatusColor(order.status) }}>{order.status.toUpperCase()}</span>
                    </div>
                    <div className="order-details">
                      <p><strong>Room:</strong> {order.roomNumber}</p>
                      <p><strong>Items:</strong> {order.items?.length || 0}</p>
                      <p><strong>Amount:</strong> ₹{order.totalAmount?.toFixed(2) || 0}</p>
                      <p><strong>Est. Time:</strong> {order.estimatedDeliveryTime} mins</p>
                    </div>
                    {order.items && order.items.length > 0 && (
                      <div className="order-items">
                        <strong>Items ordered:</strong>
                        {order.items.map((item, idx) => (
                          <div key={idx} style={{ fontSize: '12px', marginLeft: '10px' }}>
                            • {item.name || item.itemName} x{item.quantity}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="order-actions" style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {order.status === 'pending' && (
                        <>
                          <button onClick={() => handleUpdateOrderStatus(order._id, 'confirmed')} style={{flex: 1, padding: '8px', backgroundColor: '#2196F3', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Confirm</button>
                          <button onClick={() => handleRejectOrder(order)} style={{flex: 1, padding: '8px', backgroundColor: '#f44336', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Reject</button>
                        </>
                      )}
                      {order.status === 'confirmed' && (
                        <button onClick={() => handleUpdateOrderStatus(order._id, 'preparing')} style={{flex: 1, padding: '8px', backgroundColor: '#9C27B0', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Start Preparing</button>
                      )}
                      {order.status === 'preparing' && (
                        <button onClick={() => handleUpdateOrderStatus(order._id, 'ready')} style={{flex: 1, padding: '8px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Mark Ready</button>
                      )}
                      {order.status === 'ready' && (
                        <button onClick={() => handleUpdateOrderStatus(order._id, 'delivered')} style={{flex: 1, padding: '8px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Deliver</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="menu-section">
            <h2>📋 Menu Management</h2>
            <button className="btn-add-item" onClick={() => setShowAddMenu(!showAddMenu)}>+ Add Menu Item</button>
            
            {showAddMenu && (
              <form onSubmit={handleAddMenuItem} style={{marginBottom: '20px', padding: '15px', border: '1px solid #ddd', borderRadius: '4px'}}>
                <input
                  type="text"
                  placeholder="Item Name"
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({...menuForm, name: e.target.value})}
                  style={{width: '100%', padding: '8px', marginBottom: '10px', borderRadius: '4px', border: '1px solid #ddd'}}
                />
                <select
                  value={menuForm.category}
                  onChange={(e) => setMenuForm({...menuForm, category: e.target.value})}
                  style={{width: '100%', padding: '8px', marginBottom: '10px', borderRadius: '4px', border: '1px solid #ddd'}}
                >
                  <option value="">Select Category</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Meals">Meals</option>
                  <option value="Snacks">Snacks</option>
                  <option value="Desserts">Desserts</option>
                </select>
                <input
                  type="number"
                  placeholder="Price"
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({...menuForm, price: e.target.value})}
                  style={{width: '100%', padding: '8px', marginBottom: '10px', borderRadius: '4px', border: '1px solid #ddd'}}
                />
                <label style={{marginBottom: '10px', display: 'block'}}>
                  <input
                    type="checkbox"
                    checked={menuForm.available}
                    onChange={(e) => setMenuForm({...menuForm, available: e.target.checked})}
                  /> Available
                </label>
                <button type="submit" style={{padding: '10px 20px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer'}}>Add Item</button>
              </form>
            )}

            <div className="menu-items">
              {menuItems.map(item => (
                <div key={item.id} className="menu-item" style={{padding: '15px', border: '1px solid #eee', borderRadius: '4px', marginBottom: '10px'}}>
                  <h4>{item.name}</h4>
                  <p className="category" style={{color: '#666', fontSize: '12px', margin: '5px 0'}}>{item.category}</p>
                  <p className="price" style={{fontSize: '18px', fontWeight: 'bold', color: '#2196F3', margin: '5px 0'}}>₹{item.price}</p>
                  <div className="availability" style={{marginTop: '10px'}}>
                    <button 
                      onClick={() => handleToggleAvailability(item)}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: item.available ? '#4CAF50' : '#ccc',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        marginRight: '10px',
                        fontSize: '12px'
                      }}
                    >
                      {item.available ? '✓ Available' : '✗ Unavailable'}
                    </button>
                    <button 
                      onClick={() => handleDeleteMenuItem(item.id)}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: '#f44336',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="reports-section">
            <h2>📊 Revenue Reports</h2>
            {analytics ? (
              <div className="report-stats">
                <div className="report-card" style={{padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '15px'}}>
                  <h3>Today's Revenue</h3>
                  <p className="amount" style={{fontSize: '28px', fontWeight: 'bold', color: '#4CAF50', margin: '10px 0'}}>₹{analytics.todayRevenue || 0}</p>
                </div>
                <div className="report-card" style={{padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '15px'}}>
                  <h3>Total Orders</h3>
                  <p className="amount" style={{fontSize: '28px', fontWeight: 'bold', color: '#2196F3', margin: '10px 0'}}>{analytics.totalOrders || 0}</p>
                </div>
                <div className="report-card" style={{padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '15px'}}>
                  <h3>Delivered Orders</h3>
                  <p className="amount" style={{fontSize: '28px', fontWeight: 'bold', color: '#9C27B0', margin: '10px 0'}}>{analytics.deliveredOrders || 0}</p>
                </div>
                <div className="report-card" style={{padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '15px'}}>
                  <h3>Rejected Orders</h3>
                  <p className="amount" style={{fontSize: '28px', fontWeight: 'bold', color: '#f44336', margin: '10px 0'}}>{analytics.rejectedOrders || 0}</p>
                </div>
                <div className="report-card" style={{padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '15px'}}>
                  <h3>Avg Order Value</h3>
                  <p className="amount" style={{fontSize: '28px', fontWeight: 'bold', color: '#FF9800', margin: '10px 0'}}>₹{analytics.averageOrderValue || 0}</p>
                </div>
                <div className="report-card" style={{padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px'}}>
                  <h3>Total Revenue (All Time)</h3>
                  <p className="amount" style={{fontSize: '28px', fontWeight: 'bold', color: '#009688', margin: '10px 0'}}>₹{analytics.totalRevenue || 0}</p>
                </div>
              </div>
            ) : (
              <div className="empty-state">Loading analytics...</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default HotelierPortal;
