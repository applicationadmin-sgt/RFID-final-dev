const axios = require('axios');

async function testBackend() {
  try {
    console.log('🧪 Testing Backend Health...');
    
    // Test health endpoint
    const healthResponse = await axios.get('http://localhost:5000/health');
    console.log('✅ Health Check:', healthResponse.data);
    
    // Test superadmin login
    console.log('\n🔐 Testing Superadmin Login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      uid: '12345',
      password: '12345'
    });
    
    console.log('✅ Login Success:', {
      success: loginResponse.data.success,
      message: loginResponse.data.message,
      user: loginResponse.data.data.user
    });
    
    console.log('\n🎉 All tests passed! Backend is working correctly.');
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testBackend();