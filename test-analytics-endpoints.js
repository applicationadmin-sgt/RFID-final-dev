// Test Analytics Endpoints
const testAnalyticsEndpoints = async () => {
    console.log('🧪 Testing Analytics Endpoints...');
    console.log('=======================================');

    try {
        // First, login to get a token
        console.log('1️⃣ Getting authentication token...');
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

        if (!loginResponse.ok) {
            console.log('❌ Login failed:', loginResponse.status);
            return;
        }

        const loginData = await loginResponse.json();
        const token = loginData.token;
        console.log('✅ Successfully authenticated');

        // Test 2: Analytics Dashboard
        console.log('\n2️⃣ Testing /api/analytics/dashboard...');
        const dashboardResponse = await fetch('http://localhost:5000/api/analytics/dashboard', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Origin': 'http://localhost:3000'
            }
        });

        console.log('📊 Dashboard Status:', dashboardResponse.status);
        if (dashboardResponse.ok) {
            const dashboardData = await dashboardResponse.json();
            console.log('✅ Dashboard endpoint working');
            console.log('📈 Total Users:', dashboardData.data?.totalUsers);
            console.log('💳 Total Cards:', dashboardData.data?.totalCards);
        } else {
            console.log('❌ Dashboard endpoint failed');
        }

        // Test 3: Analytics Cards
        console.log('\n3️⃣ Testing /api/analytics/cards...');
        const cardsResponse = await fetch('http://localhost:5000/api/analytics/cards', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Origin': 'http://localhost:3000'
            }
        });

        console.log('📊 Cards Analytics Status:', cardsResponse.status);
        if (cardsResponse.ok) {
            const cardsData = await cardsResponse.json();
            console.log('✅ Cards analytics endpoint working');
            console.log('💳 Active Cards:', cardsData.data?.activeCards);
        } else {
            console.log('❌ Cards analytics endpoint failed');
        }

        // Test 4: Departments
        console.log('\n4️⃣ Testing /api/departments...');
        const departmentsResponse = await fetch('http://localhost:5000/api/departments', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Origin': 'http://localhost:3000'
            }
        });

        console.log('📊 Departments Status:', departmentsResponse.status);
        if (departmentsResponse.ok) {
            const departmentsData = await departmentsResponse.json();
            console.log('✅ Departments endpoint working');
            console.log('🏢 Number of departments:', departmentsData.data?.length);
        } else {
            console.log('❌ Departments endpoint failed');
        }

        console.log('\n=======================================');
        console.log('🎯 Analytics Endpoints Test Complete!');

    } catch (error) {
        console.log('⚠️ Test Error:', error.message);
    }
};

// Run the test
testAnalyticsEndpoints();