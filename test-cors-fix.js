// Test CORS Fix - Verify login endpoint works from frontend origin
const testCORSFix = async () => {
    try {
        console.log('🧪 Testing CORS Fix...');
        
        const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'http://localhost:3000'
            },
            body: JSON.stringify({
                login: '12345',
                password: '12345'
            }),
            credentials: 'include'
        });

        console.log('📊 Response Status:', loginResponse.status);
        console.log('📋 Response Headers:');
        
        for (const [key, value] of loginResponse.headers.entries()) {
            if (key.toLowerCase().includes('cors') || key.toLowerCase().includes('origin')) {
                console.log(`   ${key}: ${value}`);
            }
        }

        if (loginResponse.ok) {
            const result = await loginResponse.json();
            console.log('✅ CORS Fix Successful!');
            console.log('🎯 Login Result:', result.success ? 'SUCCESS' : 'FAILED');
            console.log('👤 User Role:', result.user?.role || 'Unknown');
        } else {
            console.log('❌ Request failed with status:', loginResponse.status);
            const errorText = await loginResponse.text();
            console.log('📝 Error:', errorText);
        }

    } catch (error) {
        if (error.message.includes('CORS')) {
            console.log('❌ CORS Error Still Present:', error.message);
        } else {
            console.log('⚠️ Network Error:', error.message);
        }
    }
};

// Run the test
testCORSFix();