// Complete System Test - Login Fix + Backend Status
const testCompleteSystem = async () => {
    try {
        console.log('🧪 Testing Complete System...');
        console.log('=====================================');

        // Test 1: Backend Health Check
        console.log('\n1️⃣ Testing Backend Health...');
        const healthResponse = await fetch('http://localhost:5000/health');
        console.log('✅ Backend Health Status:', healthResponse.status);

        // Test 2: Valid Superadmin Login
        console.log('\n2️⃣ Testing Valid Superadmin Login...');
        const validLoginResponse = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'http://localhost:3000'
            },
            body: JSON.stringify({
                login: '12345',
                password: '12345'
            })
        });
        
        console.log('📊 Valid Login Status:', validLoginResponse.status);
        if (validLoginResponse.ok) {
            const validResult = await validLoginResponse.json();
            console.log('✅ Valid Login Success:', validResult.success);
            console.log('👤 User:', validResult.user?.displayName);
        } else {
            console.log('❌ Valid Login Failed');
        }

        // Test 3: Invalid Login (should return 401, not 503)
        console.log('\n3️⃣ Testing Invalid Login...');
        const invalidLoginResponse = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'http://localhost:3000'
            },
            body: JSON.stringify({
                login: 'wronguser',
                password: 'wrongpass'
            })
        });
        
        console.log('📊 Invalid Login Status:', invalidLoginResponse.status);
        if (invalidLoginResponse.status === 401) {
            console.log('✅ Invalid Login Correctly Returns 401 (Unauthorized)');
        } else if (invalidLoginResponse.status === 503) {
            console.log('❌ Invalid Login Still Returns 503 (Service Unavailable)');
        } else {
            console.log('⚠️ Invalid Login Returns Unexpected Status:', invalidLoginResponse.status);
        }

        // Test 4: Frontend Accessibility
        console.log('\n4️⃣ Testing Frontend...');
        const frontendResponse = await fetch('http://localhost:3000');
        console.log('📊 Frontend Status:', frontendResponse.status);
        if (frontendResponse.ok) {
            console.log('✅ Frontend is accessible');
        } else {
            console.log('❌ Frontend is not accessible');
        }

        console.log('\n=====================================');
        console.log('🎯 System Test Complete!');
        
        // Summary
        const allTestsPassed = 
            healthResponse.status === 200 &&
            validLoginResponse.status === 200 &&
            invalidLoginResponse.status === 401 &&
            frontendResponse.status === 200;
            
        if (allTestsPassed) {
            console.log('🎉 ALL TESTS PASSED - System is working correctly!');
            console.log('🔑 You can now login with UID: 12345, Password: 12345');
        } else {
            console.log('⚠️ Some tests failed - check individual results above');
        }

    } catch (error) {
        console.log('⚠️ Test Error:', error.message);
    }
};

// Run the complete test
testCompleteSystem();