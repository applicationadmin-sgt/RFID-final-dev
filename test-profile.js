// Test with superadmin  
const http = require('http');

let token = '';

function login() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      login: '12345',  // superadmin uid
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
        try {
          const parsed = JSON.parse(response);
          console.log('Login Response:', JSON.stringify(parsed, null, 2));
          if (parsed.success && parsed.user && parsed.user.token) {
            token = parsed.user.token;
            console.log('✅ Logged in as superadmin');
            resolve();
          } else {
            reject('Login failed: ' + JSON.stringify(parsed));
          }
        } catch (e) {
          reject('Parse error: ' + e.message + '\nResponse: ' + response);
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function getProfile() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/profile',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let response = '';
      res.on('data', chunk => response += chunk);
      res.on('end', () => {
        console.log('\n✅ Got response, status:', res.statusCode);
        if (res.statusCode === 304) {
          console.log('Status 304 Not Modified - Data unchanged');
          resolve({});
          return;
        }
        
        try {
          const parsed = JSON.parse(response);
          console.log('\n📋 PROFILE RESPONSE:');
          console.log(JSON.stringify(parsed, null, 2));
          
          if (parsed.user) {
            console.log('\n🔍 KEY FIELDS:');
            console.log('Role:', parsed.user.role);
            console.log('Department Permissions:', JSON.stringify(parsed.user.departmentPermissions, null, 2));
          }
          
          resolve(parsed);
        } catch (e) {
          reject('Parse error: ' + e.message + '\nResponse: ' + response);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function run() {
  try {
    await login();
    await getProfile();
  } catch (error) {
    console.error('ERROR:', error);
  }
}

setTimeout(run, 500);
