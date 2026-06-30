const axios = require('axios');

async function testStudentAPI() {
  try {
    // First login to get token
    console.log('1. Logging in...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful');

    // Test hierarchy endpoints first
    console.log('\n2. Testing hierarchy endpoints...');
    
    // Get faculties
    const facultiesResponse = await axios.get('http://localhost:5000/api/hierarchy/faculties?limit=100&isActive=true', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (facultiesResponse.data.success && facultiesResponse.data.data.faculties.length > 0) {
      console.log('✅ Faculties found:', facultiesResponse.data.data.faculties.length);
      
      const facultyId = facultiesResponse.data.data.faculties[0].id;
      console.log('Using faculty:', facultiesResponse.data.data.faculties[0].facultyName);
      
      // Get departments for this faculty
      const departmentsResponse = await axios.get(`http://localhost:5000/api/hierarchy/departments?facultyId=${facultyId}&limit=100&isActive=true`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (departmentsResponse.data.success && departmentsResponse.data.data.departments.length > 0) {
        console.log('✅ Departments found:', departmentsResponse.data.data.departments.length);
        
        const departmentId = departmentsResponse.data.data.departments[0].id;
        console.log('Using department:', departmentsResponse.data.data.departments[0].departmentName);
        
        // Get programs for this department
        const programsResponse = await axios.get(`http://localhost:5000/api/hierarchy/programs?departmentId=${departmentId}&limit=100&isActive=true`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (programsResponse.data.success && programsResponse.data.data.programs.length > 0) {
          console.log('✅ Programs found:', programsResponse.data.data.programs.length);
          
          const programId = programsResponse.data.data.programs[0].id;
          console.log('Using program:', programsResponse.data.data.programs[0].programName);
          
          // Now test student creation
          console.log('\n3. Testing student creation...');
          
          const studentData = {
            firstName: 'Test',
            middleName: 'Middle',
            lastName: 'Student',
            registrationNo: 'REG' + Date.now(),
            phone: '9876543210',
            email: `test.student+${Date.now()}@gmail.com`,
            facultyId: facultyId,
            departmentId: departmentId,
            programId: programId
          };
          
          const createResponse = await axios.post('http://localhost:5000/api/students', studentData, {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (createResponse.data.success) {
            console.log('✅ Student created successfully');
            console.log('Student ID:', createResponse.data.data.studentId);
            
            // Test search
            console.log('\n4. Testing student search...');
            const searchResponse = await axios.get(`http://localhost:5000/api/students/search?registrationNo=${studentData.registrationNo}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (searchResponse.data.success) {
              console.log('✅ Student search successful');
              console.log('Found student:', searchResponse.data.data.firstName, searchResponse.data.data.lastName);
            } else {
              console.log('❌ Student search failed:', searchResponse.data.error);
            }
          } else {
            console.log('❌ Student creation failed:', createResponse.data.error);
          }
        } else {
          console.log('❌ No programs found');
        }
      } else {
        console.log('❌ No departments found');
      }
    } else {
      console.log('❌ No faculties found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testStudentAPI();