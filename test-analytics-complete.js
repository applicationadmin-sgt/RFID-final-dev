const BASE_URL = 'http://localhost:5000';

// Test configuration
const testConfig = {
  // You'll need to replace this with a valid JWT token from your system
  authToken: 'your-jwt-token-here',
  
  // Test endpoints
  endpoints: {
    global: '/api/analytics/global',
    department: '/api/analytics/department/',
    dashboard: '/api/analytics/dashboard'
  }
};

async function testAnalyticsEndpoint(endpoint, description, headers = {}) {
  console.log(`\n🧪 Testing: ${description}`);
  console.log(`   URL: ${BASE_URL}${endpoint}`);
  
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log(`   ✅ Success (${response.status})`);
      console.log(`   📊 Data keys:`, Object.keys(data));
      if (data.data) {
        console.log(`   📈 Analytics keys:`, Object.keys(data.data));
      }
    } else {
      console.log(`   ❌ Failed (${response.status}): ${data.error || data.message}`);
    }
    
    return { success: response.ok, data, status: response.status };
  } catch (error) {
    console.log(`   ❌ Network Error: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function runAnalyticsTests() {
  console.log('🚀 Starting Analytics Endpoints Test Suite');
  console.log('='.repeat(50));

  const authHeaders = {
    'Authorization': `Bearer ${testConfig.authToken}`
  };

  // Test 1: Global Analytics (requires view_analytics permission)
  await testAnalyticsEndpoint(
    testConfig.endpoints.global,
    'Global Analytics - All Departments',
    authHeaders
  );

  // Test 2: Department-specific Analytics
  const departments = ['ADMISSION', 'REGISTRAR', 'HR_TEACHING', 'HR_NON_TEACHING'];
  
  for (const dept of departments) {
    await testAnalyticsEndpoint(
      `${testConfig.endpoints.department}${dept}`,
      `Department Analytics - ${dept}`,
      authHeaders
    );
  }

  // Test 3: Dashboard Analytics (backward compatibility)
  await testAnalyticsEndpoint(
    testConfig.endpoints.dashboard,
    'Dashboard Analytics - Legacy Endpoint',
    authHeaders
  );

  // Test 4: Test with filters
  const filtersQuery = '?department=ADMISSION&status=pending&search=test';
  await testAnalyticsEndpoint(
    `${testConfig.endpoints.global}${filtersQuery}`,
    'Global Analytics with Filters',
    authHeaders
  );

  // Test 5: Test without authentication
  await testAnalyticsEndpoint(
    testConfig.endpoints.global,
    'Global Analytics - No Auth (should fail)'
  );

  console.log('\n' + '='.repeat(50));
  console.log('🏁 Analytics Tests Complete');
  console.log('\n📝 To run these tests:');
  console.log('1. Update testConfig.authToken with a valid JWT token');
  console.log('2. Ensure backend server is running on localhost:5000');
  console.log('3. Run: node test-analytics-complete.js');
}

// Additional helper function to test frontend components
function generateTestData() {
  console.log('\n📋 Sample Analytics Data Structure:');
  
  const sampleData = {
    success: true,
    data: {
      summary: {
        activeCards: 4892,
        pendingRequests: 83,
        reissueRequests: 47
      },
      departmentBreakdown: [
        { name: 'Admission', activeCards: 2345, pending: 47, reissue: 23 },
        { name: 'Registrar', activeCards: 1889, pending: 23, reissue: 15 },
        { name: 'HR-Faculty', activeCards: 432, pending: 8, reissue: 6 },
        { name: 'HR-Staff', activeCards: 226, pending: 5, reissue: 3 }
      ],
      monthlyTrends: [
        { month: 'Jan 2024', cards: 380, reissue: 12 },
        { month: 'Feb 2024', cards: 420, reissue: 8 },
        { month: 'Mar 2024', cards: 456, reissue: 15 },
        { month: 'Apr 2024', cards: 502, reissue: 18 },
        { month: 'May 2024', cards: 478, reissue: 11 },
        { month: 'Jun 2024', cards: 534, reissue: 9 }
      ],
      recentActivity: [
        {
          id: '1',
          cardId: 'STU-2024-001',
          name: 'John Doe',
          type: 'Student',
          status: 'Printed',
          date: '2024-11-28T10:30:00Z'
        },
        {
          id: '2',
          cardId: 'EMP-HR-042',
          name: 'Jane Smith',
          type: 'Employee',
          status: 'Pending',
          date: '2024-11-28T09:15:00Z'
        }
      ]
    }
  };

  console.log(JSON.stringify(sampleData, null, 2));
}

// Test permission scenarios
function testPermissionScenarios() {
  console.log('\n🔒 Permission Testing Scenarios:');
  console.log('');
  
  console.log('1. Superadmin User:');
  console.log('   - Can access /api/analytics/global');
  console.log('   - Can access any /api/analytics/department/{dept}');
  console.log('   - Sees all department data');
  console.log('');
  
  console.log('2. User with view_analytics permission:');
  console.log('   - Can access /api/analytics/global');
  console.log('   - Can access any /api/analytics/department/{dept}');
  console.log('   - Sees cross-department analytics');
  console.log('');
  
  console.log('3. User with department_analytics permission:');
  console.log('   - Cannot access /api/analytics/global');
  console.log('   - Can only access their own department endpoint');
  console.log('   - Sees only their department data');
  console.log('');
  
  console.log('4. User without analytics permissions:');
  console.log('   - Cannot access any analytics endpoints');
  console.log('   - Gets 403 Forbidden response');
}

// Run tests if this script is executed directly
if (require.main === module) {
  console.log('⚠️  IMPORTANT: Update testConfig.authToken before running tests!');
  console.log('');
  
  runAnalyticsTests();
  generateTestData();
  testPermissionScenarios();
}

module.exports = {
  testAnalyticsEndpoint,
  runAnalyticsTests,
  generateTestData,
  testPermissionScenarios
};