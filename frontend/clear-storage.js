// Clear browser storage to fix token refresh infinite loop
if (typeof window !== 'undefined') {
  localStorage.clear();
  sessionStorage.clear();
  console.log('Browser storage cleared!');
  
  // Also clear any cookies if needed
  document.cookie.split(";").forEach(function(c) { 
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
  });
  
  // Reload the page
  window.location.reload();
}