/**
 * Application Configuration
 * Dynamically detects backend URL based on where the frontend is accessed from
 */

// Get the hostname and port frontend is being served from
const frontendHost = window.location.hostname;
const frontendPort = window.location.port;

// Determine backend URL dynamically
let API_BASE_URL;
let SOCKET_URL;

// If accessed from localhost on desktop, assume backend is on same IP
if (frontendHost === 'localhost' || frontendHost === '127.0.0.1') {
  API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5005/api';
  SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5005';
} else {
  // If accessed from a different IP (mobile/tablet), use that IP for backend
  // Assume backend is running on port 5005 on the same machine
  API_BASE_URL = `http://${frontendHost}:5005/api`;
  SOCKET_URL = `http://${frontendHost}:5005`;
}

console.log(`[CONFIG] Frontend Host: ${frontendHost}:${frontendPort}`);
console.log(`[CONFIG] Using API: ${API_BASE_URL}`);
console.log(`[CONFIG] Using Socket: ${SOCKET_URL}`);

export { API_BASE_URL, SOCKET_URL };
