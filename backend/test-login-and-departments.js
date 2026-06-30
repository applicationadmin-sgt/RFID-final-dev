const http = require('http');

const makeRequest = (options, data = null) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            data: JSON.parse(responseData)
          });
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
};

const testLoginAndDepartments = async () => {
  try {
    console.log('🔐 Step 1: Logging in to get fresh token...\n');
    
    // Login first
    const loginOptions = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const loginData = {
      login: '12345',
      password: '12345'
    };

    const loginResponse = await makeRequest(loginOptions, loginData);
    
    if (loginResponse.statusCode === 200 && loginResponse.data.success) {
      console.log('✅ Login successful!');
      const token = loginResponse.data.token;
      console.log('🎫 Token obtained\n');
      
      // Now test departments endpoint
      console.log('📋 Step 2: Testing departments endpoint...\n');
      
      const departmentsOptions = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/department-management/departments',
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };

      const deptResponse = await makeRequest(departmentsOptions);
      
      if (deptResponse.statusCode === 200) {
        console.log('✅ Departments API Response Success!');
        console.log('📋 Response Data:');
        console.log(JSON.stringify(deptResponse.data, null, 2));
        
        // Check if permissions are included
        if (deptResponse.data.success && deptResponse.data.data && deptResponse.data.data.length > 0) {
          const firstDept = deptResponse.data.data[0];
          if (firstDept.availablePermissions && firstDept.availablePermissions.length > 0) {
            console.log('\n✅ Permissions structure is present!');
            console.log(`📝 Sample permissions for ${firstDept.name}:`);
            firstDept.availablePermissions.forEach((perm, index) => {
              console.log(`   ${index + 1}. ${perm.name} (${perm.key})`);
              if (perm.description) {
                console.log(`      Description: ${perm.description}`);
              }
            });
          } else {
            console.log('\n❌ No permissions found in the response');
          }
        }
      } else {
        console.log('❌ Departments API Request Failed:');
        console.log(`Status: ${deptResponse.statusCode}`);
        console.log('Response:', deptResponse.data);
      }
    } else {
      console.log('❌ Login failed:');
      console.log(`Status: ${loginResponse.statusCode}`);
      console.log('Response:', loginResponse.data);
    }
  } catch (error) {
    console.log('❌ Error in test:');
    console.log(error);
  }
};

testLoginAndDepartments();