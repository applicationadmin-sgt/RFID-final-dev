// Test user management endpoints
const testUserManagement = async () => {
  const baseURL = 'http://localhost:5000';
  
  // Login as superadmin first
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
    console.error('Login failed');
    return;
  }

  const token = loginData.token;

  // Test getting roles
  console.log('\n=== Testing Roles Endpoint ===');
  const rolesResponse = await fetch(`${baseURL}/api/user-management/roles`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  const rolesData = await rolesResponse.json();
  console.log('Roles response:', rolesData);

  // Test getting departments
  console.log('\n=== Testing Departments Endpoint ===');
  const deptResponse = await fetch(`${baseURL}/api/user-management/departments`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  const deptData = await deptResponse.json();
  console.log('Departments response:', deptData);

  // Test creating a user
  console.log('\n=== Testing User Creation ===');
  const createUserResponse = await fetch(`${baseURL}/api/user-management/create`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      uid: 'test123',
      password: 'testpass123',
      role: 'student',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      phone: '+1234567890'
    })
  });

  const createUserData = await createUserResponse.json();
  console.log('Create user response:', createUserData);
};

// Run the test
testUserManagement().catch(console.error);