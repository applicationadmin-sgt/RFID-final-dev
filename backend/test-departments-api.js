const http = require('http');

const testDepartmentsAPI = () => {
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInVpZCI6IjEyMzQ1Iiwicm9sZSI6InN1cGVyYWRtaW4iLCJpYXQiOjE3MzE5MTM3OTF9.tx-3vZa0HhTKJxlRH7VFXSbOwjsTyRZu2nspMK8te9g';
  
  console.log('Testing /api/department-management/departments endpoint...\n');
  
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/department-management/departments',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const jsonData = JSON.parse(data);
        console.log('✅ API Response Success!');
        console.log('📋 Response Data:');
        console.log(JSON.stringify(jsonData, null, 2));
        
        // Check if permissions are included
        if (jsonData.success && jsonData.data && jsonData.data.length > 0) {
          const firstDept = jsonData.data[0];
          if (firstDept.availablePermissions && firstDept.availablePermissions.length > 0) {
            console.log('\n✅ Permissions structure is present!');
            console.log(`📝 Sample permissions for ${firstDept.name}:`);
            firstDept.availablePermissions.forEach((perm, index) => {
              console.log(`   ${index + 1}. ${perm.name} (${perm.key})`);
            });
          } else {
            console.log('\n❌ No permissions found in the response');
          }
        }
      } catch (parseError) {
        console.log('❌ Error parsing response:');
        console.log(parseError.message);
        console.log('Raw response:', data);
      }
    });
  });

  req.on('error', (error) => {
    console.log('❌ Error making request:');
    console.log(error);
  });

  req.end();
};

testDepartmentsAPI();