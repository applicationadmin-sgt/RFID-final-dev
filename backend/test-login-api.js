const axios = require('axios');

async function testLogin() {
  try {
    console.log('Testing login API...');
    
    // Test with SuperAdmin credentials found in database
    const response = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345', // SuperAdmin UID 
      password: '12345' // SuperAdmin password
    });
    
    console.log('Response Status:', response.status);
    console.log('Response Data:', JSON.stringify(response.data, null, 2));
    
    // Check if refresh token is present
    if (response.data.refreshToken) {
      console.log('\n✅ Refresh token is present in response');
      console.log('Refresh token:', response.data.refreshToken.substring(0, 50) + '...');
    } else {
      console.log('\n❌ Refresh token is missing from response');
    }
    
    // Check token presence
    if (response.data.token) {
      console.log('✅ Access token is present in response');
    } else {
      console.log('❌ Access token is missing from response');
    }
    
  } catch (error) {
    console.error('Error testing login API:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

testLogin();