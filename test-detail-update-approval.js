// Test script to verify detail update requests appear in approval dashboard

const http = require('http');

// Test data
let token = '';
let userId = '';

// Login first to get token
function login() {
  return new Promise((resolve, reject) => {
    const loginData = JSON.stringify({
      login: 'pawan.singh', // department head
      password: 'Pawan@123'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(loginData)
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.success && response.user.token) {
            token = response.user.token;
            userId = response.user.id;
            console.log('✅ Login successful');
            console.log('Token:', token.substring(0, 20) + '...');
            resolve();
          } else {
            reject('Login failed: ' + response.error);
          }
        } catch (e) {
          reject('Login parse error: ' + e.message);
        }
      });
    });

    req.on('error', reject);
    req.write(loginData);
    req.end();
  });
}

// Fetch pending requests with type=detail_update
function fetchDetailUpdateRequests() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/card-management/pending-requests?type=detail_update&page=1&limit=10',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log('\n📋 Detail Update Requests Response:');
          console.log(JSON.stringify(response, null, 2));

          if (response.success && response.data.requests.length > 0) {
            console.log(`\n✅ Found ${response.data.requests.length} detail update requests!`);
            resolve(response.data.requests);
          } else if (response.success && response.data.requests.length === 0) {
            console.log('\n⚠️  No detail update requests found (list is empty)');
            resolve([]);
          } else {
            reject('Failed to fetch: ' + response.error);
          }
        } catch (e) {
          reject('Parse error: ' + e.message + '\nRaw response: ' + data);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

// Main execution
async function run() {
  try {
    console.log('🔄 Testing Detail Update Request Approval Flow\n');
    
    console.log('1️⃣  Logging in as department head...');
    await login();

    console.log('\n2️⃣  Fetching pending detail update requests...');
    const requests = await fetchDetailUpdateRequests();

    if (requests.length > 0) {
      console.log('\n✨ SUCCESS! Detail update requests are now showing in approval dashboard');
      console.log('\nFirst request details:');
      console.log(JSON.stringify(requests[0], null, 2));
    } else {
      console.log('\n⚠️  No requests found - check if any detail update requests were submitted');
    }
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

// Run with delay to ensure backend is ready
setTimeout(run, 1000);
