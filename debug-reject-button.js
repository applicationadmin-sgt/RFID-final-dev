// Debug script to test reject button functionality
const http = require('http');

let token = '';
let detailUpdateRequestId = '';

function login() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      login: 'pawan.singh',
      password: 'Pawan@123'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/auth/login',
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
            console.log('✅ Logged in as department head');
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

function getPendingRequests() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/card-management/pending-requests?type=detail_update',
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
          console.log('Response Status:', res.statusCode);
          if (parsed.success && parsed.data.requests.length > 0) {
            detailUpdateRequestId = parsed.data.requests[0].id;
            console.log('✅ Found detail update request:', detailUpdateRequestId);
            resolve(parsed.data.requests[0]);
          } else {
            reject('No requests: ' + JSON.stringify(parsed));
          }
        } catch (e) {
          reject('Parse error: ' + e.message + '\nBody: ' + response);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

function testRejectEndpoint() {
  return new Promise((resolve, reject) => {
    const requestData = JSON.stringify({
      reason: 'Invalid information provided'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: `/card-management/detail-update-request/${detailUpdateRequestId}/reject`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestData)
      }
    };

    console.log('\n🔄 Testing reject endpoint...');
    console.log('URL:', `http://localhost:5000/card-management/detail-update-request/${detailUpdateRequestId}/reject`);
    console.log('Method: POST');
    console.log('Body:', { reason: 'Invalid information provided' });

    const req = http.request(options, (res) => {
      let response = '';
      res.on('data', chunk => response += chunk);
      res.on('end', () => {
        console.log('\n📨 Response Status:', res.statusCode);
        console.log('Response Headers:', res.headers);
        try {
          const parsed = JSON.parse(response);
          console.log('Response Body:', JSON.stringify(parsed, null, 2));
          
          if (res.statusCode === 200 && parsed.success) {
            console.log('✅ REJECT ENDPOINT WORKING!');
            resolve(parsed);
          } else {
            reject('Endpoint returned error: ' + JSON.stringify(parsed));
          }
        } catch (e) {
          reject('Parse error: ' + e.message + '\nResponse: ' + response);
        }
      });
    });

    req.on('error', (err) => {
      console.error('❌ Request error:', err);
      reject(err);
    });
    
    req.write(requestData);
    req.end();
  });
}

async function run() {
  try {
    console.log('🔍 DEBUGGING REJECT BUTTON FUNCTIONALITY\n');
    
    console.log('1️⃣  Logging in...');
    await login();

    console.log('\n2️⃣  Getting pending requests...');
    const request = await getPendingRequests();
    console.log('Request details:', {
      id: request.id,
      status: request.status,
      type: request.requestType,
      createdAt: request.createdAt
    });

    console.log('\n3️⃣  Testing reject endpoint...');
    const result = await testRejectEndpoint();

    console.log('\n✨ SUCCESS! Reject button functionality is working!');
    console.log('\nThe issue might be:');
    console.log('- Frontend not calling the endpoint');
    console.log('- Modal not opening');
    console.log('- Button click not triggering');
    console.log('\nCheck browser console for JavaScript errors');

  } catch (error) {
    console.error('\n❌ ERROR:', error);
  }
}

setTimeout(run, 500);
