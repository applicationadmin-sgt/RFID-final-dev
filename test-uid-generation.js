// Test UID generation endpoint
const testUIDGeneration = async () => {
  const baseURL = 'http://localhost:5000';
  
  try {
    // Login as superadmin first
    console.log('1. Logging in as superadmin...');
    const loginResponse = await fetch(`${baseURL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        uid: '12345',
        password: '12345'
      })
    });

    const loginData = await loginResponse.json();
    console.log('Login response:', loginData);

    if (!loginData.success) {
      console.error('Login failed:', loginData.error);
      return;
    }

    const token = loginData.token;

    // Test UID generation
    console.log('\n2. Testing UID generation...');
    const uidResponse = await fetch(`${baseURL}/api/user-management/generate-uid`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        role: 'student'
      })
    });

    console.log('UID generation status:', uidResponse.status);
    
    if (uidResponse.ok) {
      const uidData = await uidResponse.json();
      console.log('UID generation response:', uidData);
    } else {
      const errorText = await uidResponse.text();
      console.error('UID generation failed:', errorText);
    }

    // Test multiple UID generations
    console.log('\n3. Testing multiple UID generations...');
    for (let i = 0; i < 3; i++) {
      const response = await fetch(`${baseURL}/api/user-management/generate-uid`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role: 'faculty'
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`UID ${i + 1}:`, data.uid);
      } else {
        console.error(`UID generation ${i + 1} failed:`, response.status);
      }
    }

  } catch (error) {
    console.error('Test error:', error);
  }
};

// Run the test
console.log('Starting UID generation test...');
testUIDGeneration();