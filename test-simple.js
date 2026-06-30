const axios = require('axios');

async function testImageCaptureEndpoints() {
  try {
    console.log('🔐 Testing authentication...');
    
    // Login first
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });

    if (!loginResponse.data.success) {
      console.log('❌ Login failed:', loginResponse.data.error);
      return;
    }

    const token = loginResponse.data.data.token;
    console.log('✅ Login successful');

    // Test approved students endpoint
    console.log('\n📋 Testing approved students endpoint...');
    const studentsResponse = await axios.get('http://localhost:5000/api/students/approved?limit=5', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('✅ Approved students endpoint response:');
    console.log(`   Success: ${studentsResponse.data.success}`);
    console.log(`   Students count: ${studentsResponse.data.data?.students?.length || 0}`);
    console.log(`   Total: ${studentsResponse.data.data?.pagination?.total || 0}`);

    // If no students, let's check all students
    if ((studentsResponse.data.data?.students?.length || 0) === 0) {
      console.log('\n📋 No approved students found, checking all students...');
      const allStudentsResponse = await axios.get('http://localhost:5000/api/students?limit=5', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log(`   All students count: ${allStudentsResponse.data.data?.students?.length || 0}`);
      if (allStudentsResponse.data.data?.students?.length > 0) {
        const student = allStudentsResponse.data.data.students[0];
        console.log(`   First student status: ${student.dataEntryStatus}`);
        console.log(`   Student ID: ${student.id}`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testImageCaptureEndpoints();