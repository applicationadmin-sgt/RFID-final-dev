// Test authentication and API endpoints
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function testAuth() {
  try {
    // Test login
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        login: '12345',
        password: 'admin123'
      })
    });

    const loginData = await response.json();
    console.log('Login response:', loginData);

    if (loginData.success && loginData.token) {
      // Test profile endpoint
      const profileResponse = await fetch('http://localhost:5000/api/auth/profile', {
        headers: {
          'Authorization': `Bearer ${loginData.token}`
        }
      });

      const profileData = await profileResponse.json();
      console.log('Profile response:', profileData);

      // Test my-departments endpoint
      const deptResponse = await fetch('http://localhost:5000/api/department-management/my-departments', {
        headers: {
          'Authorization': `Bearer ${loginData.token}`
        }
      });

      const deptData = await deptResponse.json();
      console.log('My departments response:', deptData);
    }

  } catch (error) {
    console.error('Test error:', error);
  }
}

testAuth();