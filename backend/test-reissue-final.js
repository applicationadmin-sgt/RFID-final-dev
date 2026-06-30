#!/usr/bin/env node
const http = require('http');

async function testReissueRequest() {
  // Get token first
  console.log('🔐 Logging in...');
  
  const loginData = JSON.stringify({
    uid: '12345',
    password: '12345'
  });

  const loginRes = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(loginData);
    req.end();
  });

  if (!loginRes.token) {
    console.error('❌ Login failed:', loginRes);
    process.exit(1);
  }

  console.log('✅ Logged in successfully');
  const token = loginRes.token;

  // Now test reissue request
  console.log('\n🔄 Submitting reissue request...');
  
  const requestData = JSON.stringify({
    reasonCode: 'broken',
    reason: 'Broken',
    description: 'Card is physically damaged'
  });

  const result = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/card-management/reissue-request',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': requestData.length
      }
    }, (res) => {
      console.log(`📊 Response Status: ${res.statusCode}`);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Failed to parse: ${data}`));
        }
      });
    });
    req.on('error', reject);
    req.write(requestData);
    req.end();
  });

  if (result.success) {
    console.log('✅ Reissue request created successfully!');
    console.log('📝 Request ID:', result.data.request.id);
    console.log('💰 Payment Status:', result.data.request.paymentStatus);
    console.log('💵 Payment Amount:', result.data.request.paymentAmount);
  } else {
    console.log('❌ Reissue request failed:', result.error);
    console.log('📋 Details:', result.details);
  }
}

testReissueRequest().catch(err => {
  console.error('❌ Test failed:', err.message);
  process.exit(1);
});
