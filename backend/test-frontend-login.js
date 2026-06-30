// Simple test to simulate frontend login behavior
const axios = require('axios');

async function testFrontendLogin() {
  try {
    console.log('Testing frontend login behavior...');
    
    // Simulate the login request
    const response = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });
    
    console.log('✅ Login successful');
    console.log('Response data keys:', Object.keys(response.data));
    
    // Extract tokens like frontend does
    const { token, refreshToken, user } = response.data;
    
    console.log('\nToken extraction results:');
    console.log('  token exists:', !!token);
    console.log('  refreshToken exists:', !!refreshToken);
    console.log('  user exists:', !!user);
    
    // Check the condition
    if (token && refreshToken) {
      console.log('✅ Both tokens present - would call setTokens()');
      console.log('  token length:', token.length);
      console.log('  refreshToken length:', refreshToken.length);
    } else {
      console.log('❌ Missing tokens:');
      console.log('  token:', token ? 'present' : 'missing');
      console.log('  refreshToken:', refreshToken ? 'present' : 'missing');
    }
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testFrontendLogin();