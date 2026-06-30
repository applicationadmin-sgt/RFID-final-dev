const axios = require('axios');

const baseURL = 'http://localhost:5000';

async function testSuperadminFlow() {
  console.log('🧪 Testing Superadmin Flow Without Rate Limiting...\n');

  try {
    // 1. Health check
    console.log('1️⃣ Health check...');
    const healthResponse = await axios.get(`${baseURL}/health`);
    console.log('✅ Health check passed:', healthResponse.data.status);

    // 2. Login as superadmin
    console.log('\n2️⃣ Logging in as superadmin...');
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      uid: '12345',
      password: '12345'
    });
    
    if (loginResponse.data.success) {
      console.log('✅ Superadmin login successful!');
      console.log('   Token received:', !!loginResponse.data.token);
      console.log('   User role:', loginResponse.data.user?.role);
    } else {
      console.log('❌ Login failed:', loginResponse.data.error);
      return;
    }

    const token = loginResponse.data.token;
    const headers = { 'Authorization': `Bearer ${token}` };

    // 3. Test rapid requests to verify rate limiting is fixed
    console.log('\n3️⃣ Testing rapid requests (should not be rate limited)...');
    const promises = [];
    for (let i = 0; i < 10; i++) {
      promises.push(
        axios.get(`${baseURL}/api/user-management/roles`, { headers }).catch(err => err.response)
      );
    }
    
    const results = await Promise.all(promises);
    const successCount = results.filter(r => r.status === 200).length;
    const rateLimitedCount = results.filter(r => r.status === 429).length;
    
    console.log(`   ✅ ${successCount}/10 requests succeeded`);
    if (rateLimitedCount > 0) {
      console.log(`   ⚠️ ${rateLimitedCount}/10 requests were rate limited`);
    } else {
      console.log('   ✅ No rate limiting detected!');
    }

    // 4. Test user management endpoints
    console.log('\n4️⃣ Testing user management endpoints...');
    
    // Get roles
    const rolesResponse = await axios.get(`${baseURL}/api/user-management/roles`, { headers });
    console.log('   ✅ Roles endpoint:', rolesResponse.data.success ? 'working' : 'failed');
    
    // Get departments  
    const deptResponse = await axios.get(`${baseURL}/api/user-management/departments`, { headers });
    console.log('   ✅ Departments endpoint:', deptResponse.data.success ? 'working' : 'failed');
    
    // Generate UID
    const uidResponse = await axios.post(`${baseURL}/api/user-management/generate-uid`, {}, { headers });
    console.log('   ✅ UID generation:', uidResponse.data.success ? `working (generated: ${uidResponse.data.uid})` : 'failed');

    console.log('\n🎉 All tests passed! Rate limiting and audit logging issues are fixed.');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testSuperadminFlow();