// Test superadmin student creation flow
const http = require('http');

let token = '';

async function login() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      login: '12345',
      password: '12345'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = http.request(options, (res) => {
      let response = '';
      res.on('data', chunk => response += chunk);
      res.on('end', () => {
        const parsed = JSON.parse(response);
        if (parsed.success && parsed.user.token) {
          token = parsed.user.token;
          console.log('✅ Logged in as superadmin');
          resolve();
        } else {
          reject('Login failed');
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function createStudent() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      firstName: 'TestStudent',
      middleName: 'Middle',
      lastName: 'Last',
      registrationNo: `TEST${Date.now()}`,
      phone: '9876543210',
      email: `test${Date.now()}@gmail.com`,
      facultyId: '1',  // You'll need to adjust these IDs
      departmentId: '1',
      programId: '1'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/students',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = http.request(options, (res) => {
      let response = '';
      res.on('data', chunk => response += chunk);
      res.on('end', () => {
        console.log('\n📋 CREATE STUDENT RESPONSE:');
        console.log('Status:', res.statusCode);
        const parsed = JSON.parse(response);
        console.log(JSON.stringify(parsed, null, 2));
        
        if (parsed.success) {
          console.log('\n✅ VERIFICATION:');
          console.log('Student Status:', parsed.data.status);
          console.log('Expected: "pending" (requires approval)');
          console.log('Match:', parsed.data.status === 'pending' ? '✅ CORRECT' : '❌ WRONG');
        }
        
        resolve(parsed);
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function run() {
  try {
    console.log('🧪 TESTING SUPERADMIN STUDENT CREATION WORKFLOW\n');
    await login();
    await createStudent();
    console.log('\n✅ TEST COMPLETE');
    console.log('👉 Student should be in PENDING status, requiring approval');
    console.log('👉 Go to http://localhost:3000/dashboard/admission/approve-data to approve');
  } catch (error) {
    console.error('❌ ERROR:', error);
  }
}

setTimeout(run, 500);
