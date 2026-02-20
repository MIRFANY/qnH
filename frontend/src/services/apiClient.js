import axios from 'axios';

// API Base URL from environment variables
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5005/api';
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5005';

// Axios instance without '/api' for generic requests
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add authorization token to requests
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Export configured instances
export { apiClient, API_BASE_URL, SOCKET_URL };

// API Endpoint Functions
export const authAPI = {
  login: (credentials) => apiClient.post('/auth/login', credentials),
  register: (userData) => apiClient.post('/auth/register', userData),
  logout: () => apiClient.post('/auth/logout'),
  verify: (token) => apiClient.post('/auth/verify-token', { token }),
};

export const guestAPI = {
  getMenu: () => apiClient.get('/guest/menu'),
  placeOrder: (orderData) => apiClient.post('/guest/orders', orderData),
  getOrders: () => apiClient.get('/guest/orders'),
  getOrderStatus: (orderId) => apiClient.get(`/guest/orders/${orderId}`),
  getBillings: () => apiClient.get('/guest/billings'),
};

export const hotelierAPI = {
  getOrders: () => apiClient.get('/hotelier/orders'),
  acceptOrder: (orderId) => apiClient.post(`/hotelier/orders/${orderId}/accept`),
  rejectOrder: (orderId) => apiClient.post(`/hotelier/orders/${orderId}/reject`),
  updateMenu: (menuData) => apiClient.post('/hotelier/menu', menuData),
  getMenu: () => apiClient.get('/hotelier/menu'),
};

export const adminAPI = {
  getDashboard: () => apiClient.get('/admin/dashboard'),
  getUsers: () => apiClient.get('/admin/users'),
  getOrders: () => apiClient.get('/admin/orders'),
};

export default apiClient;
