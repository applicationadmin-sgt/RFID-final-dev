const axios = require('axios');

async function testDepartmentAssignment() {
  try {
    // First login
    console.log('1. Logging in...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });
    
    const token = loginResponse.data.token;
    console.log('✓ Login successful');
    
    // Get a real user ID first
    console.log('2. Getting user list...');
    const usersResponse = await axios.get('http://localhost:5000/api/user-management/list', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('✓ Users retrieved:', usersResponse.data.users?.length || 0);
    
    // Use the first user that's not the superadmin
    const targetUser = usersResponse.data.users?.find(u => u.role !== 'superadmin');
    if (!targetUser) {
      console.log('No target user found, creating a test scenario with a UUID');
      const testUserId = '550e8400-e29b-41d4-a716-446655440000'; // Test UUID
      
      // Test department assignment
      console.log('3. Testing department assignment...');
      const assignmentData = {
        departmentAssignments: [
          {
            department: 'ADMISSION',
            permissions: ['student_data_entry_edit', 'approve_student_data']
          }
        ]
      };
      
      const response = await axios.post(
        `http://localhost:5000/api/department-management/user/${testUserId}/departments`,
        assignmentData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('✓ Assignment successful:', response.data);
    } else {
      console.log(`3. Using target user: ${targetUser.uid} (${targetUser.email})`);
      
      // Test department assignment
      console.log('4. Testing department assignment...');
      const assignmentData = {
        departmentAssignments: [
          {
            department: 'ADMISSION',
            permissions: ['student_data_entry_edit', 'approve_student_data']
          }
        ]
      };
      
      const response = await axios.post(
        `http://localhost:5000/api/department-management/user/${targetUser.id}/departments`,
        assignmentData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('✓ Assignment successful:', response.data);
    }
    
  } catch (error) {
    console.error('❌ Error occurred:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', error.response.data);
      if (error.response.data.error) {
        console.error('Error details:', error.response.data.error);
      }
    } else if (error.request) {
      console.error('No response received:', error.request);
    } else {
      console.error('Error message:', error.message);
    }
  }
}

testDepartmentAssignment();