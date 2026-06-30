const axios = require('axios');

async function testDepartmentAssignment() {
  try {
    // First login
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });
    
    const token = loginResponse.data.token;
    console.log('Login successful');
    
    // Test department assignment
    const assignmentData = {
      departmentAssignments: [
        {
          department: 'ADMISSION',
          permissions: ['read', 'write', 'manage']
        }
      ]
    };
    
    console.log('Testing department assignment...');
    const response = await axios.post(
      'http://localhost:5000/api/department-management/user/test-user-id/departments',
      assignmentData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('Success:', response.data);
    
  } catch (error) {
    console.error('Error details:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Message:', error.message);
    }
  }
}

testDepartmentAssignment();