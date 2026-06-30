// CRITICAL: This runs BEFORE any React code
// It sets the backend URL based on current hostname
(function() {
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const backendPort = 5000;
    const backendUrl = `${protocol}//${hostname}:${backendPort}/api`;
    
    // Set as global variable that api.ts can use
    window.__BACKEND_URL__ = backendUrl;
    
    console.log('%c[CONFIG] Backend URL set to: ' + backendUrl, 'color: #00ff00; font-weight: bold; font-size: 14px');
    console.log('%c[CONFIG] Current location: ' + window.location.href, 'color: #00aaff; font-weight: bold; font-size: 14px');
    
    // If on network (not localhost), show warning about cache
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      console.log('%c[CONFIG] ⚠️ Network device detected! If login fails, clear browser cache (Ctrl+Shift+Delete)', 'color: #ff9900; font-weight: bold; font-size: 14px');
    }
  }
})();
