// Test script to verify the isPrinted feature works end-to-end
// Run this in the browser console at http://localhost:3000/dashboard/admission/card-printing

async function testIsPrintedFeature() {
  console.log('🧪 Testing isPrinted Feature...\n');
  
  try {
    // Test 1: Check if API endpoint exists
    console.log('1️⃣ Testing mark-printed endpoint...');
    const testStudentId = 'd8a16fed-2b9e-4e28-8681-a39741674492'; // Replace with actual ID from dashboard
    
    const response = await fetch(
      `http://localhost:5000/api/student-approvals/mark-printed/${testStudentId}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Endpoint working!');
      console.log('Response:', data);
      console.log('Card marked as printed:', data.data.isPrinted);
    } else {
      console.error('❌ Endpoint returned:', response.status);
    }
    
    // Test 2: Check if card is excluded from next query
    console.log('\n2️⃣ Checking if printed card is excluded from ready-for-printing...');
    
    const readyResponse = await fetch(
      'http://localhost:5000/api/student-approvals/ready-for-printing?limit=100',
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
    
    if (readyResponse.ok) {
      const readyData = await readyResponse.json();
      const studentExists = readyData.data.some(s => s.id === testStudentId);
      
      if (!studentExists) {
        console.log('✅ Printed card correctly excluded from dashboard!');
        console.log(`📊 Total ready students: ${readyData.data.length}`);
      } else {
        console.warn('⚠️ Card still appears in ready list');
      }
    }
    
    console.log('\n✨ Test completed!');
    
  } catch (error) {
    console.error('Error during test:', error);
  }
}

// Run the test
testIsPrintedFeature();
