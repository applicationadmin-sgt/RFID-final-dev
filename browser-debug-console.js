// Run this in browser console at http://localhost:3000/dashboard/admission/card-printing
// Copy and paste the entire function below

async function debugCardPrinting() {
  console.clear();
  console.log('=== DEBUGGING CARD PRINTING ISSUE ===\n');

  try {
    // 1. Check what API returns
    const response = await fetch('/api/student-approvals/ready-for-printing?limit=100');
    const data = await response.json();
    
    console.log(`API Response status: ${response.status}`);
    console.log(`Students returned: ${data.data?.length || 0}`);
    
    if (data.data && data.data.length > 0) {
      console.log('\n📊 STUDENTS FROM API:\n');
      data.data.forEach((student, idx) => {
        console.log(`${idx + 1}. ${student.firstName} (ID: ${student.id.substring(0, 8)}...)`);
        console.log(`   Cards count: ${student.cards?.length || 0}`);
        if (student.cards && student.cards.length > 0) {
          student.cards.forEach(card => {
            console.log(`     - Card ${card.id.substring(0,8)}...: isPrinted=${card.isPrinted}`);
          });
        }
        console.log('');
      });
    } else {
      console.log('❌ NO STUDENTS RETURNED FROM API');
      console.log('Full response:', data);
    }

    // 2. Check window state (if component is using state)
    console.log('\n\n=== CHECKING COMPONENT STATE ===\n');
    
    // Try to find React state (requires React DevTools or if exposed in window)
    if (window.__NEXT_DATA__) {
      console.log('Next.js data available');
    }

  } catch (error) {
    console.error('Error:', error);
  }
}

// Run it
debugCardPrinting();
