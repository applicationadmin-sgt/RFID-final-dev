// Test Frontend CSS and Login Button
const testFrontendCSS = async () => {
    try {
        console.log('🧪 Testing Frontend CSS and Login...');
        
        // Test 1: Check if frontend loads
        const frontendResponse = await fetch('http://localhost:3000');
        console.log('📊 Frontend Status:', frontendResponse.status);
        
        if (frontendResponse.ok) {
            const htmlContent = await frontendResponse.text();
            
            // Check if Tailwind CSS classes are present
            const hasTailwindClasses = htmlContent.includes('bg-primary-500') || 
                                     htmlContent.includes('text-white') ||
                                     htmlContent.includes('rounded-md');
            
            console.log('🎨 Tailwind Classes Present:', hasTailwindClasses);
            
            // Check if the login form is present
            const hasLoginForm = htmlContent.includes('Sign In') || 
                               htmlContent.includes('login') ||
                               htmlContent.includes('Email Address or UID');
            
            console.log('📝 Login Form Present:', hasLoginForm);
            
            // Check for critical CSS files
            const hasCSSImports = htmlContent.includes('globals.css') ||
                                htmlContent.includes('tailwind') ||
                                htmlContent.includes('styles');
            
            console.log('📄 CSS Imports Present:', hasCSSImports);
            
        } else {
            console.log('❌ Frontend not accessible');
        }

        // Test 2: Quick login test
        console.log('\n🔑 Testing Login API...');
        const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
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
        
        console.log('📊 Login API Status:', loginResponse.status);
        if (loginResponse.ok) {
            const result = await loginResponse.json();
            console.log('✅ Login API Working:', result.success);
        }

        console.log('\n🎯 Next Steps:');
        console.log('1. Open browser to http://localhost:3000');
        console.log('2. Enter UID: 12345, Password: 12345');
        console.log('3. Click Sign In button');

    } catch (error) {
        console.log('⚠️ Test Error:', error.message);
    }
};

// Run the test
testFrontendCSS();