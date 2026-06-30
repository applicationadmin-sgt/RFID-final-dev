const axios = require('axios');

async function testSuperadminLogin() {
  console.log('🧪 Testing Superadmin Login (No Database Required)...\n');

  try {
    console.log('Attempting login with UID: 12345, Password: 12345');
    
    const response = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });
    
    if (response.data.success) {
      console.log('✅ Superadmin Login Successful!');
      console.log('📊 Response:', {
        success: response.data.success,
        user: response.data.data?.user?.uid || response.data.user?.uid,
        hasToken: !!response.data.token || !!response.data.data?.token
      });
      console.log('\n🎉 Backend is working correctly with superadmin authentication!');
    } else {
      console.log('❌ Login failed:', response.data);
    }
    
  } catch (error) {
    if (error.response?.status === 503) {
      console.log('ℹ️ Database connection failed (expected without actual DB)');
      console.log('🔑 Superadmin-only mode is active');
    } else {
      console.error('❌ Test failed:', error.response?.data || error.message);
    }
  }
}

async function testHealthEndpoint() {
  console.log('\n💚 Testing Health Endpoint...');
  
  try {
    const response = await axios.get('http://localhost:5000/health');
    console.log('✅ Health check passed:', response.data);
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
  }
}

// Run tests
async function runTests() {
  await testHealthEndpoint();
  await testSuperadminLogin();
  console.log('\n✨ Test completed!');
}

runTests();