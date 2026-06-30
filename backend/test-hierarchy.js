const axios = require('axios');

async function testHierarchy() {
  try {
    console.log('Testing hierarchy endpoints...');

    // Login first
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });

    const token = loginResponse.data.token;
    console.log('✅ Login successful');

    // Test faculties endpoint
    const facultiesResponse = await axios.get('http://localhost:5000/api/hierarchy/faculties?limit=100&isActive=true', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    console.log('✅ Faculties endpoint works');
    console.log('Faculties found:', facultiesResponse.data.data.faculties.length);

    if (facultiesResponse.data.data.faculties.length > 0) {
      const facultyId = facultiesResponse.data.data.faculties[0].id;

      // Test departments endpoint
      const departmentsResponse = await axios.get(`http://localhost:5000/api/hierarchy/departments?facultyId=${facultyId}&limit=100&isActive=true`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('✅ Departments endpoint works');
      console.log('Departments found:', departmentsResponse.data.data.departments.length);

      if (departmentsResponse.data.data.departments.length > 0) {
        const departmentId = departmentsResponse.data.data.departments[0].id;

        // Test programs endpoint
        const programsResponse = await axios.get(`http://localhost:5000/api/hierarchy/programs?departmentId=${departmentId}&limit=100&isActive=true`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log('✅ Programs endpoint works');
        console.log('Programs found:', programsResponse.data.data.programs.length);
      }
    }

    console.log('✅ All hierarchy endpoints are working!');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testHierarchy();