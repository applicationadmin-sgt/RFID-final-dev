// Test Backend Fix - Verify 503 error is resolved
const testBackendFix = async () => {
    try {
        console.log('🧪 Testing Backend Login Fix...');
        
        const response = await fetch('http://localhost:5000/api/auth/login', {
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

        console.log('📊 Response Status:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('✅ SUCCESS - Backend Fix Working!');
            console.log('🎯 Login Success:', result.success);
            console.log('👤 User Data:', {
                id: result.user?.id,
                uid: result.user?.uid,
                displayName: result.user?.displayName,
                firstName: result.user?.firstName,
                lastName: result.user?.lastName,
                role: result.user?.role
            });
            console.log('🔐 Token Received:', !!result.token);
        } else {
            const errorText = await response.text();
            console.log('❌ Login Failed:', response.status, errorText);
        }

    } catch (error) {
        console.log('⚠️ Network Error:', error.message);
    }
};

// Run the test
testBackendFix();