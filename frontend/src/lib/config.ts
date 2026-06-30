/**
 * Centralized backend URL configuration
 * This ensures all components use the correct backend URL based on current hostname
 */

/**
 * Get the backend base URL (without /api)
 * Automatically detects the correct network IP using HTTPS
 */
export function getBackendUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://localhost:5000'; // SSR fallback
  }

  // Use global variable if available (set by config.js in <head>)
  if (window.__BACKEND_URL__) {
    // Remove /api suffix if present
    return window.__BACKEND_URL__.replace('/api', '');
  }

  // Auto-detect from current hostname and use HTTPS
  const hostname = window.location.hostname;
  const port = 5000;
  
  // Use same IP as frontend but port 5000 for backend
  return `https://${hostname}:${port}`;
}

/**
 * Get the backend API URL (with /api)
 * Automatically detects the correct network IP using HTTPS
 */
export function getApiUrl(): string {
  return `${getBackendUrl()}/api`;
}

/**
 * Helper to construct full API endpoint URL
 * @param endpoint - API endpoint path (e.g., '/user-management/list')
 * @returns Full URL (e.g., 'https://10.20.62.103:5000/api/user-management/list')
 */
export function getApiEndpoint(endpoint: string): string {
  // Remove leading slash if present
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  return `${getApiUrl()}/${cleanEndpoint}`;
}

// Log for debugging
if (typeof window !== 'undefined') {
  console.log('[Config] Backend URL:', getBackendUrl());
  console.log('[Config] API URL:', getApiUrl());
}
