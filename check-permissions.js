// Check current user permissions
const http = require('http');

let token = '';

function login() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      login: 'pawan.singh',
      password: 'Pawan@123'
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
          if (parsed.success && parsed.user.token) {
            token = parsed.user.token;
            console.log('✅ Logged in');
            resolve();
          } else {
            reject('Login failed: ' + parsed.error);
          }
        } catch (e) {
          reject('Parse error: ' + e.message);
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
        try {
          const parsed = JSON.parse(response);
          console.log('\n📋 PROFILE RESPONSE:');
          console.log(JSON.stringify(parsed, null, 2));
          
          if (parsed.user) {
            console.log('\n🔍 KEY FIELDS:');
            console.log('Role:', parsed.user.role);
            console.log('Department Permissions:', parsed.user.departmentPermissions);
            console.log('Department Permissions Type:', typeof parsed.user.departmentPermissions);
            console.log('Department Permissions Is Array:', Array.isArray(parsed.user.departmentPermissions));
            
            if (Array.isArray(parsed.user.departmentPermissions)) {
              console.log('Number of permissions:', parsed.user.departmentPermissions.length);
              parsed.user.departmentPermissions.forEach((perm, idx) => {
                console.log(`\n  Permission ${idx}:`, JSON.stringify(perm, null, 4));
              });
            }
          }
          
          resolve(parsed);
        } catch (e) {
          reject('Parse error: ' + e.message);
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
