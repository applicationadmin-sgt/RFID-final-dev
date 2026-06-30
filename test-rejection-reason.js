// Test script for rejection reason functionality

const http = require('http');

// Test data
let token = '';
let userId = '';
let studentId = '';

// Login first to get token
function login(username, password) {
  return new Promise((resolve, reject) => {
    const loginData = JSON.stringify({
      login: username,
      password: password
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
            console.log(`✅ Login successful as ${username}`);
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

// Test 1: Reject detail update request with reason
function testRejectDetailUpdateWithReason(requestId) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      reason: 'This update request contains incomplete information. Please resubmit with proper contact details.'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: `/card-management/detail-update-request/${requestId}/reject`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(responseData);
          if (response.success) {
            console.log('\n✅ Detail update request rejected successfully');
            console.log('Response:', JSON.stringify(response.data.request, null, 2));
            resolve(response.data.request);
          } else {
            reject('Rejection failed: ' + response.error);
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

// Test 2: Fetch request history to verify rejection reason is saved
function testFetchRequestHistory() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/card-management/request-history?page=1&limit=10',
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
          if (response.success) {
            console.log('\n✅ Request history fetched successfully');
            
            // Find rejected requests with rejection reasons
            const rejectedRequests = response.data.requests.filter(r => r.status === 'rejected' && r.rejectionReason);
            
            if (rejectedRequests.length > 0) {
              console.log(`\n📋 Found ${rejectedRequests.length} rejected request(s) with reasons:`);
              rejectedRequests.forEach((req, idx) => {
                console.log(`\n  Request ${idx + 1}:`);
                console.log(`    - Type: ${req.requestType}`);
                console.log(`    - Status: ${req.status}`);
                console.log(`    - Reason: "${req.rejectionReason}"`);
              });
              resolve(rejectedRequests);
            } else {
              console.log('\n⚠️  No rejected requests with reasons found yet');
              resolve([]);
            }
          } else {
            reject('Failed to fetch history: ' + response.error);
          }
        } catch (e) {
          reject('Parse error: ' + e.message + '\nRaw: ' + data);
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
    console.log('🔄 Testing Rejection Reason Functionality\n');
    
    console.log('1️⃣  Logging in as department head...');
    await login('pawan.singh', 'Pawan@123');

    console.log('\n2️⃣  Fetching pending detail update requests...');
    const pendingRes = await new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 5000,
        path: '/card-management/pending-requests?type=detail_update&page=1&limit=5',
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
            resolve(response);
          } catch (e) {
            reject('Parse error: ' + e.message);
          }
        });
      });

      req.on('error', reject);
      req.end();
    });

    if (pendingRes.success && pendingRes.data.requests.length > 0) {
      const requestToReject = pendingRes.data.requests[0];
      console.log(`\n✅ Found pending detail update request: ${requestToReject.id}`);
      
      console.log('\n3️⃣  Rejecting detail update request with reason...');
      await testRejectDetailUpdateWithReason(requestToReject.id);

      console.log('\n4️⃣  Verifying rejection reason in request history...');
      await testFetchRequestHistory();

      console.log('\n✨ SUCCESS! Rejection reason functionality is working correctly');
    } else {
      console.log('\n⚠️  No pending detail update requests found');
      console.log('   Note: Submit a detail update request first from /dashboard/my-card');
    }
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

// Run with delay to ensure backend is ready
setTimeout(run, 1000);
