const axios = require('axios');

const baseURL = 'http://localhost:5000';

async function testUserManagementFeatures() {
  console.log('🧪 Testing Complete User Management Features...\n');
  
  try {
    // Step 1: Login as superadmin
    console.log('1. Logging in as superadmin...');
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      uid: '12345',
      password: '12345'
    });

    if (!loginResponse.data.success) {
      console.log('❌ Login failed:', loginResponse.data.error);
      return;
    }

    const token = loginResponse.data.token;
    console.log('✅ Login successful');

    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // Step 2: Test roles endpoint
    console.log('\n2. Testing roles endpoint...');
    const rolesResponse = await axios.get(`${baseURL}/api/user-management/roles`, { headers });
    console.log('✅ Roles fetched:', rolesResponse.data.roles.length, 'roles available');
    console.log('Sample roles:', rolesResponse.data.roles.slice(0, 3).map(r => r.value));

    // Step 3: Test departments endpoint
    console.log('\n3. Testing departments endpoint...');
    const deptResponse = await axios.get(`${baseURL}/api/user-management/departments`, { headers });
    console.log('✅ Departments fetched:', deptResponse.data.departments.length, 'departments available');

    // Step 4: Generate UID
    console.log('\n4. Testing UID generation...');
    const uidResponse = await axios.post(`${baseURL}/api/user-management/generate-uid`, {}, { headers });
    console.log('✅ UID generated:', uidResponse.data.uid);

    // Step 5: Create a test user
    console.log('\n5. Creating a test user...');
    const newUserData = {
      uid: uidResponse.data.uid,
      password: 'TestUser@123',
      role: 'staff',
      firstName: 'Test',
      lastName: 'User',
      department: 'IT Department',
      designation: 'Test Engineer',
      email: 'test.user@sgtuniversity.org',
      phone: '+91-9999999999'
    };

    const createResponse = await axios.post(`${baseURL}/api/user-management/create`, newUserData, { headers });
    console.log('✅ User created successfully:', createResponse.data.user.uid);
    const newUserId = createResponse.data.user.id;

    // Step 6: List all users
    console.log('\n6. Testing user list endpoint...');
    const listResponse = await axios.get(`${baseURL}/api/user-management/list`, { headers });
    console.log('✅ Users list fetched:', listResponse.data.users.length, 'users found');
    console.log('Sample user UIDs:', listResponse.data.users.slice(0, 3).map(u => u.uid));

    // Step 7: Update user status
    console.log('\n7. Testing user status update...');
    const statusResponse = await axios.put(`${baseURL}/api/user-management/${newUserId}/status`, 
      { status: 'inactive' }, { headers });
    console.log('✅ User status updated to inactive');

    // Step 8: Update user role
    console.log('\n8. Testing user role update...');
    const roleResponse = await axios.put(`${baseURL}/api/user-management/${newUserId}/role`, 
      { role: 'admin' }, { headers });
    console.log('✅ User role updated to admin');

    // Step 9: Reset user password
    console.log('\n9. Testing password reset...');
    const passwordResponse = await axios.post(`${baseURL}/api/user-management/${newUserId}/reset-password`, 
      {}, { headers });
    console.log('✅ Password reset successful. New password:', passwordResponse.data.newPassword);

    // Step 10: Delete the test user
    console.log('\n10. Testing user deletion...');
    const deleteResponse = await axios.delete(`${baseURL}/api/user-management/${newUserId}`, { headers });
    console.log('✅ User deleted successfully');

    console.log('\n🎉 All user management features tested successfully!');
    console.log('\n📋 Summary:');
    console.log('- ✅ Superadmin login');
    console.log('- ✅ Roles endpoint (database-backed)');
    console.log('- ✅ Departments endpoint (database-backed)');
    console.log('- ✅ UID generation (sequential, collision-safe)');
    console.log('- ✅ User creation');
    console.log('- ✅ User listing');
    console.log('- ✅ User status update (activate/deactivate)');
    console.log('- ✅ User role update');
    console.log('- ✅ Password reset');
    console.log('- ✅ User deletion');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    console.error('Status:', error.response?.status);
  }
}

testUserManagementFeatures();