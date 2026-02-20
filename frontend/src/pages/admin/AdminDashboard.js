import React, { useState, useEffect } from 'react';
import './AdminDashboard.css';
import axios from 'axios';
import { API_BASE_URL } from '../../config/config';

function AdminDashboard({ onLogout }) {
  const [stats, setStats] = useState(null);
  const [hoteliers, setHoteliers] = useState([]);
  const [guests, setGuests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [statsRes, hotelsRes, guestsRes, ordersRes, revenueRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/admin/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/hoteliers`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/guests`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/orders`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/analytics/revenue`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (hotelsRes.data.success) setHoteliers(hotelsRes.data.hoteliers);
      if (guestsRes.data.success) setGuests(guestsRes.data.guests);
      if (ordersRes.data.success) setOrders(ordersRes.data.orders);
      if (revenueRes.data.success) setRevenue(revenueRes.data.analytics);
    } catch (error) {
      console.error('[ADMIN] Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#4CAF50',
      inactive: '#999',
      delivered: '#4CAF50',
      pending: '#FF9800',
      confirmed: '#2196F3',
      preparing: '#9C27B0',
      ready: '#4CAF50',
      rejected: '#f44336',
    };
    return colors[status] || '#999';
  };

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>⚙️ Admin Dashboard</h1>
        <button className="logout-btn" onClick={onLogout}>Logout</button>
      </div>

      <div className="admin-tabs">
        <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>📊 Dashboard</button>
        <button className={`tab-btn ${activeTab === 'hoteliers' ? 'active' : ''}`} onClick={() => setActiveTab('hoteliers')}>🏨 Hoteliers ({hoteliers.length})</button>
        <button className={`tab-btn ${activeTab === 'guests' ? 'active' : ''}`} onClick={() => setActiveTab('guests')}>👥 Guests ({guests.length})</button>
        <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>📦 Orders ({orders.length})</button>
        <button className={`tab-btn ${activeTab === 'revenue' ? 'active' : ''}`} onClick={() => setActiveTab('revenue')}>💰 Revenue</button>
      </div>

      <div className="admin-content">
        {loading ? (
          <div className="empty-state">Loading data...</div>
        ) : (
          <>
            {activeTab === 'dashboard' && stats && (
              <div className="dashboard-section">
                <h2>📊 Dashboard Overview</h2>
                <div className="stats-grid">
                  <div className="stat-card" style={{backgroundColor: '#E3F2FD'}}>
                    <h3>Total Hoteliers</h3>
                    <p className="stat-value" style={{color: '#2196F3'}}>{stats.totalHoteliers}</p>
                  </div>
                  <div className="stat-card" style={{backgroundColor: '#F3E5F5'}}>
                    <h3>Total Guests</h3>
                    <p className="stat-value" style={{color: '#9C27B0'}}>{stats.totalGuests}</p>
                  </div>
                  <div className="stat-card" style={{backgroundColor: '#FFF3E0'}}>
                    <h3>Total Orders</h3>
                    <p className="stat-value" style={{color: '#FF9800'}}>{stats.totalOrders}</p>
                  </div>
                  <div className="stat-card" style={{backgroundColor: '#E8F5E9'}}>
                    <h3>Delivered Orders</h3>
                    <p className="stat-value" style={{color: '#4CAF50'}}>{stats.deliveredOrders}</p>
                  </div>
                  <div className="stat-card" style={{backgroundColor: '#FCE4EC'}}>
                    <h3>Pending Orders</h3>
                    <p className="stat-value" style={{color: '#E91E63'}}>{stats.pendingOrders}</p>
                  </div>
                  <div className="stat-card" style={{backgroundColor: '#E0F2F1'}}>
                    <h3>Total Revenue</h3>
                    <p className="stat-value" style={{color: '#009688'}}>₹{stats.totalRevenue.toLocaleString()}</p>
                  </div>
                  <div className="stat-card" style={{backgroundColor: '#F1F8E9'}}>
                    <h3>Avg Order Value</h3>
                    <p className="stat-value" style={{color: '#7CB342'}}>₹{stats.averageOrderValue}</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'hoteliers' && (
              <div className="hoteliers-section">
                <h2>🏨 Hoteliers Management</h2>
                {hoteliers.length === 0 ? (
                  <div className="empty-state">No hoteliers registered</div>
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Mobile</th>
                          <th>Email</th>
                          <th>Joined</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hoteliers.map(h => (
                          <tr key={h._id}>
                            <td><strong>{h.name}</strong></td>
                            <td>{h.mobileNumber}</td>
                            <td>{h.email || '-'}</td>
                            <td>{new Date(h.createdAt).toLocaleDateString()}</td>
                            <td><span style={{backgroundColor: '#4CAF50', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '12px'}}>Active</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'guests' && (
              <div className="guests-section">
                <h2>👥 Active Guests</h2>
                {guests.length === 0 ? (
                  <div className="empty-state">No guests registered</div>
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Mobile</th>
                          <th>Email</th>
                          <th>Joined</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {guests.map(g => (
                          <tr key={g._id}>
                            <td><strong>{g.name}</strong></td>
                            <td>{g.mobileNumber}</td>
                            <td>{g.email || '-'}</td>
                            <td>{new Date(g.createdAt).toLocaleDateString()}</td>
                            <td><span style={{backgroundColor: '#4CAF50', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '12px'}}>Active</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="orders-section">
                <h2>📦 All Orders</h2>
                {orders.length === 0 ? (
                  <div className="empty-state">No orders placed</div>
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order #</th>
                          <th>Room</th>
                          <th>Items</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Ordered At</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice().reverse().map(o => (
                          <tr key={o._id}>
                            <td><strong>{o.orderNumber}</strong></td>
                            <td>{o.roomNumber}</td>
                            <td>{o.items?.length || 0}</td>
                            <td>₹{o.totalAmount?.toFixed(2) || 0}</td>
                            <td>
                              <span style={{
                                backgroundColor: getStatusColor(o.status),
                                color: 'white',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontSize: '12px',
                                textTransform: 'capitalize'
                              }}>
                                {o.status}
                              </span>
                            </td>
                            <td>{new Date(o.createdAt).toLocaleTimeString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'revenue' && revenue && (
              <div className="revenue-section">
                <h2>💰 Revenue Analytics</h2>
                <div style={{backgroundColor: '#f5f5f5', padding: '20px', borderRadius: '8px', marginBottom: '20px'}}>
                  <h3>Total Revenue: <span style={{color: '#009688', fontSize: '28px'}}>₹{revenue.totalRevenue.toLocaleString()}</span></h3>
                </div>

                <h3>Revenue by Hotelier</h3>
                {revenue.revenueByHotelier && revenue.revenueByHotelier.length > 0 ? (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Hotelier</th>
                          <th>Total Orders</th>
                          <th>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {revenue.revenueByHotelier.map((h, idx) => (
                          <tr key={idx}>
                            <td><strong>{h.hotelierName}</strong></td>
                            <td>{h.totalOrders}</td>
                            <td style={{fontWeight: 'bold', color: '#009688'}}>₹{h.revenue.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">No revenue data available</div>
                )}

                {revenue.dailyRevenue && Object.keys(revenue.dailyRevenue).length > 0 && (
                  <>
                    <h3 style={{marginTop: '30px'}}>Daily Revenue</h3>
                    <div className="table-container">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Revenue</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(revenue.dailyRevenue)
                            .sort((a, b) => new Date(b[0]) - new Date(a[0]))
                            .map(([date, rev], idx) => (
                              <tr key={idx}>
                                <td>{date}</td>
                                <td style={{fontWeight: 'bold', color: '#009688'}}>₹{rev.toLocaleString()}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
