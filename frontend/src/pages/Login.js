import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import { authAPI } from '../services/apiClient';

function Login({ onLogin }) {
  const navigate = useNavigate();
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('guest');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('[LOGIN] Submitting login form:', { mobileNumber, role });

    try {
      console.log('[LOGIN] Calling API...');
      const response = await authAPI.login({
        mobileNumber,
        password,
        role,
      });

      console.log('[LOGIN] API response:', response.data);
      const { token } = response.data;
      
      // Call onLogin to update App state
      onLogin(token, role);
      console.log('[LOGIN] State updated, redirecting...');
      
      // Use navigate instead of window.location.href to preserve state
      setTimeout(() => {
        if (role === 'admin') {
          navigate('/admin');
        } else if (role === 'hotelier') {
          navigate('/hotelier');
        } else {
          navigate('/guest');
        }
      }, 100); // Small delay to ensure state is set
      
    } catch (err) {
      console.error('[LOGIN] Error:', err);
      console.error('[LOGIN] Error response:', err.response);
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>🏨 Hotel Room Service</h1>
        <h2>Login</h2>
        
        <div style={{
          backgroundColor: "#e3f2fd",
          border: "1px solid #2196F3",
          borderRadius: "5px",
          padding: "10px",
          marginBottom: "20px",
          fontSize: "13px",
          color: "#1565c0"
        }}>
          <strong>✅ Default Admin Account:</strong>
          <br/>Mobile: <strong>9999999999</strong>
          <br/>Password: <strong>admin123</strong>
        </div>
        
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Select Role</label>
            <select 
              value={role} 
              onChange={(e) => setRole(e.target.value)}
              className="form-input"
            >
              <option value="guest">👥 Guest</option>
              <option value="hotelier">🏨 Hotelier</option>
              <option value="admin">⚙️ Admin</option>
            </select>
          </div>

          <div className="form-group">
            <label>Mobile Number</label>
            <input 
              type="tel" 
              placeholder="Enter your mobile number"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="form-input"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="register-link">
          Don't have an account? <a href="/register">Register here</a>
        </p>
      </div>
    </div>
  );
}

export default Login;
