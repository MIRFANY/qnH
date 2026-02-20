import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import HotelierPortal from './pages/hotelier/HotelierPortal';
import GuestApp from './pages/guest/GuestApp';
import Login from './pages/Login';
import Register from './pages/Register';
import HomePage from './pages/HomePage';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    console.log('[APP] Initializing auth - Token:', token ? 'YES' : 'NO', 'Role:', role);
    if (token && role) {
      setIsAuthenticated(true);
      setUserRole(role);
      console.log('[APP] Auth restored from localStorage');
    }
  }, []);

  const handleLogin = (token, role) => {
    console.log('[APP] handleLogin called - Role:', role);
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
    setIsAuthenticated(true);
    setUserRole(role);
    console.log('[APP] Auth state updated - isAuthenticated:', true, 'role:', role);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setIsAuthenticated(false);
    setUserRole(null);
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route 
          path="/login" 
          element={<Login onLogin={handleLogin} />} 
        />
        <Route 
          path="/register" 
          element={<Register />} 
        />
        <Route 
          path="/admin/*" 
          element={
            isAuthenticated && userRole === 'admin' ? (
              <>
                <AdminDashboard />
              </>
            ) : (
              <>
                {console.log('[ROUTE] Admin - Redirecting to login. Auth:', isAuthenticated, 'Role:', userRole)}
                <Navigate to="/login" replace />
              </>
            )
          } 
        />
        <Route 
          path="/hotelier/*" 
          element={
            isAuthenticated && userRole === 'hotelier' ? (
              <HotelierPortal onLogout={handleLogout} />
            ) : (
              <>
                {console.log('[ROUTE] Hotelier - Redirecting to login. Auth:', isAuthenticated, 'Role:', userRole)}
                <Navigate to="/login" replace />
              </>
            )
          } 
        />
        <Route 
          path="/guest/*" 
          element={
            isAuthenticated && userRole === 'guest' ? (
              <GuestApp onLogout={handleLogout} />
            ) : (
              <>
                {console.log('[ROUTE] Guest - Redirecting to login. Auth:', isAuthenticated, 'Role:', userRole)}
                <Navigate to="/login" replace />
              </>
            )
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;
