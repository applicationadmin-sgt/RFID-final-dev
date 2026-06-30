// Quick check for user permissions
// Run this in browser console

console.log('=== Quick Permission Check ===');
const userData = localStorage.getItem('user');
if (userData) {
  const user = JSON.parse(userData);
  console.log('User role:', user.role);
  console.log('Department permissions:', user.departmentPermissions);
  
  if (user.departmentPermissions) {
    user.departmentPermissions.forEach((dept, index) => {
      console.log(`${index + 1}. ${dept.department}:`, dept.permissions);
      const hasAnalytics = Array.isArray(dept.permissions) 
        ? dept.permissions.includes('Analytics')
        : dept.permissions?.Analytics === true;
      console.log(`   - Has Analytics: ${hasAnalytics}`);
    });
  }
} else {
  console.log('No user data in localStorage');
}
console.log('=== End Check ===');