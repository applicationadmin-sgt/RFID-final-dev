// Debug script to check user permissions in localStorage
// Run this in browser console on the analytics page

console.log('=== USER PERMISSION DEBUG ===');

// Check localStorage
const userData = localStorage.getItem('user');
console.log('Raw user data from localStorage:', userData);

if (userData) {
  try {
    const parsedUser = JSON.parse(userData);
    console.log('Parsed user object:', parsedUser);
    console.log('User ID:', parsedUser.id);
    console.log('User role:', parsedUser.role);
    console.log('User permissions array:', parsedUser.permissions);
    console.log('User department:', parsedUser.department);
    
    // Check specific permission
    const hasAnalytics = parsedUser.permissions?.includes('Analytics');
    console.log('Has "Analytics" permission:', hasAnalytics);
    
    const hasViewAnalytics = parsedUser.permissions?.includes('view_analytics');
    console.log('Has "view_analytics" permission:', hasViewAnalytics);
    
    const isSuperAdmin = parsedUser.role === 'SUPERADMIN';
    console.log('Is SUPERADMIN:', isSuperAdmin);
    
    // Check what the global access check would return
    const hasGlobalAccess = parsedUser.permissions?.includes('Analytics') || parsedUser.role === 'SUPERADMIN';
    console.log('Should have global access:', hasGlobalAccess);
    
  } catch (error) {
    console.error('Error parsing user data:', error);
  }
} else {
  console.log('No user data found in localStorage');
}

// Also check session storage
const sessionUser = sessionStorage.getItem('user');
console.log('Session storage user data:', sessionUser);

console.log('=== END DEBUG ===');