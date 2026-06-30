const http = require('http');

// First, we need a token. Let's get one by logging in first
async function login() {
  return new Promise((resolve, reject) => {
    const loginData = JSON.stringify({
      uid: '12345',
      password: '12345'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          console.log('✅ Login successful');
          console.log('Token:', parsed.token);
          resolve(parsed.token);
        } catch (e) {
          console.error('❌ Failed to parse login response:', e.message);
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(loginData);
    req.end();
  });
}

async function testReissueRequest(token) {
  return new Promise((resolve, reject) => {
    const testData = JSON.stringify({
      reasonCode: 'broken',
      reason: 'Card is broken',
      description: 'The card is physically damaged'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/card-management/reissue-request',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': testData.length
      }
    };

    const req = http.request(options, (res) => {
      console.log(`\n📊 Response Status: ${res.statusCode}`);
      
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          console.log('📝 Response Data:', JSON.stringify(parsed, null, 2));
          resolve(parsed);
        } catch (e) {
          console.error('❌ Failed to parse response:', e.message);
          console.error('Raw response:', data);
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(testData);
    req.end();
  });
}

async function main() {
  try {
    console.log('🔐 Logging in...');
    const token = await login();
    
    console.log('\n🔄 Creating reissue request...');
    const result = await testReissueRequest(token);
    
    if (result.success) {
      console.log('✅ Reissue request created successfully!');
    } else {
      console.log('❌ Reissue request failed:', result.error);
    }
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

main();
