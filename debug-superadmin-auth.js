// Test Auth Controller - Debug superadmin login
const testSuperadminAuth = async () => {
    try {
        console.log('🧪 Testing Superadmin Auth...');
        
        const testData = {
            login: '12345',
            password: '12345'
        };
        
        console.log('📝 Sending data:', testData);
        
        const response = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'http://localhost:3000'
            },
            body: JSON.stringify(testData)
        });

        console.log('📊 Response Status:', response.status);
        console.log('📋 Response Headers:');
        for (const [key, value] of response.headers.entries()) {
            console.log(`   ${key}: ${value}`);
        }

        const responseText = await response.text();
        console.log('📄 Response Body:', responseText);

        if (response.ok) {
            console.log('✅ SUCCESS - Superadmin login working!');
        } else {
            console.log('❌ FAILED - Superadmin login not working');
            if (response.status === 401) {
                console.log('🔍 Issue: Unauthorized - superadmin check may be failing');
            }
        }

    } catch (error) {
        console.log('⚠️ Network Error:', error.message);
    }
};

// Run the test
testSuperadminAuth();