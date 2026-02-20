import React from 'react';
import '../App.css';

function HomePage() {
  return (
    <div className="homepage">
      <div className="container">
        <h1>🏨 Hotel Room Service Management App</h1>
        <p>Efficient ordering system for guests, hoteliers, and administrators</p>
        
        <div className="portal-cards">
          {/* Guest Portal */}
          <a href="/login?role=guest" className="portal-card guest-card">
            <div className="card-icon">👥</div>
            <h2>Guest Portal</h2>
            <p>Scan QR, browse menu & place orders</p>
            <ul>
              <li>QR Code Scanning</li>
              <li>Menu Browsing</li>
              <li>Real-time Order Tracking</li>
              <li>Billing Management</li>
            </ul>
          </a>

          {/* Hotelier Portal */}
          <a href="/login?role=hotelier" className="portal-card hotelier-card">
            <div className="card-icon">🏨</div>
            <h2>Hotelier Portal</h2>
            <p>Manage menu & receive real-time orders</p>
            <ul>
              <li>Menu Management</li>
              <li>Real-time Notifications</li>
              <li>Order Management</li>
              <li>Revenue Reports</li>
            </ul>
          </a>

          {/* Admin Dashboard */}
          <a href="/login?role=admin" className="portal-card admin-card">
            <div className="card-icon">⚙️</div>
            <h2>Admin Dashboard</h2>
            <p>Manage hoteliers, guests & orders</p>
            <ul>
              <li>Hotelier Management</li>
              <li>Guest Monitoring</li>
              <li>System Analytics</li>
              <li>Configuration</li>
            </ul>
          </a>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
