// Browser Console Debugging Functions
// Paste these functions in the browser console at http://localhost:3000/dashboard/admission/card-printing

// ============================================================
// FUNCTION 1: Check how many cards are printed vs unprinted
// ============================================================
async function checkCardStatus() {
  console.log('\n📊 CHECKING CARD STATUS IN DATABASE...\n');
  
  try {
    // This requires calling the backend directly
    const token = localStorage.getItem('token');
    
    // Get all ready-for-printing students
    const response = await fetch('http://localhost:5000/api/student-approvals/ready-for-printing?limit=100', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.error('❌ API Error:', response.status, response.statusText);
      return;
    }
    
    const data = await response.json();
    const students = data.data || [];
    
    console.log(`✅ API returned: ${students.length} students with unprinted cards`);
    console.log('\nBreakdown:');
    
    let cardsInfo = {
      noCards: 0,
      unprintedCards: 0,
      printedCards: 0
    };
    
    students.forEach((student, idx) => {
      const cards = student.cards || [];
      const printedCount = cards.filter(c => c.isPrinted === true).length;
      const unprintedCount = cards.filter(c => c.isPrinted === false).length;
      
      console.log(`${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`   Unprinted cards: ${unprintedCount}, Printed cards: ${printedCount}`);
      console.log(`   Student ID: ${student.id}`);
      
      if (cards.length === 0) cardsInfo.noCards++;
      cardsInfo.unprintedCards += unprintedCount;
      cardsInfo.printedCards += printedCount;
    });
    
    console.log('\n📈 TOTALS:');
    console.log(`  Students with no cards: ${cardsInfo.noCards}`);
    console.log(`  Unprinted cards ready: ${cardsInfo.unprintedCards}`);
    console.log(`  Printed cards (hidden): ${cardsInfo.printedCards}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================
// FUNCTION 2: Count isPrinted values in database
// ============================================================
async function countPrintedCards() {
  console.log('\n📊 COUNTING isPrinted VALUES IN DATABASE...\n');
  
  try {
    const token = localStorage.getItem('token');
    
    // We'll fetch and count from the students endpoint
    const response = await fetch('http://localhost:5000/api/student-approvals/ready-for-printing?limit=100', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.error('❌ API Error:', response.status);
      return;
    }
    
    const data = await response.json();
    const students = data.data || [];
    
    let printedCount = 0;
    let unprintedCount = 0;
    
    students.forEach(student => {
      const cards = student.cards || [];
      cards.forEach(card => {
        if (card.isPrinted === true) {
          printedCount++;
        } else if (card.isPrinted === false) {
          unprintedCount++;
        }
      });
    });
    
    console.log(`✅ Cards in ready-for-printing query:`);
    console.log(`   isPrinted = true: ${printedCount}`);
    console.log(`   isPrinted = false: ${unprintedCount}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================
// FUNCTION 3: Test the mark-printed endpoint
// ============================================================
async function testMarkPrinted(studentId) {
  console.log(`\n📝 TESTING MARK-PRINTED for student: ${studentId}\n`);
  
  try {
    const token = localStorage.getItem('token');
    
    const response = await fetch(`http://localhost:5000/api/student-approvals/mark-printed/${studentId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Mark-printed successful!');
      console.log(`   Card ID: ${data.data?.cardId}`);
      console.log(`   isPrinted: ${data.data?.isPrinted}`);
      console.log(`   Message: ${data.message}`);
    } else {
      console.error('❌ Error:', data.error || data.message);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================
// FUNCTION 4: Check what the dashboard is showing
// ============================================================
function checkDashboardState() {
  console.log('\n🖥️  CHECKING DASHBOARD STATE...\n');
  
  // Try to access React state through window object
  const students = window.__STUDENTS || null;
  
  if (students) {
    console.log(`✅ Dashboard showing: ${students.length} students`);
    students.forEach((student, idx) => {
      console.log(`  ${idx + 1}. ${student.firstName} ${student.lastName} (${student.registrationNo})`);
    });
  } else {
    console.log('❌ Could not find students in window state');
    console.log('Try console method 1 instead: checkCardStatus()');
  }
}

// ============================================================
// FUNCTION 4B: Inspect API Response Structure
// ============================================================
async function inspectApiResponse() {
  console.log('\n🔎 INSPECTING API RESPONSE STRUCTURE...\n');
  
  try {
    const token = localStorage.getItem('token');
    const response = await fetch('http://localhost:5000/api/student-approvals/ready-for-printing?limit=100', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    console.log('Full API Response:');
    console.log(JSON.stringify(data, null, 2));
    
    console.log('\n\nFirst student structure (if exists):');
    if (data.data && data.data.length > 0) {
      console.log(JSON.stringify(data.data[0], null, 2));
    } else {
      console.log('No students in response');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================
// FUNCTION 5: Debug filter logic step-by-step
// ============================================================
async function debugFilterLogic() {
  console.log('\n🔍 DEBUGGING FILTER LOGIC STEP-BY-STEP...\n');
  
  try {
    const token = localStorage.getItem('token');
    
    console.log('STEP 1: Check ready-for-printing query');
    const readyResponse = await fetch('http://localhost:5000/api/student-approvals/ready-for-printing?limit=100', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const readyData = await readyResponse.json();
    const readyStudents = readyData.data || [];
    console.log(`  Result: ${readyStudents.length} students`);
    
    if (readyStudents.length > 0) {
      console.log(`  ✅ Filter is working! Students with unprinted cards:`);
      readyStudents.forEach(student => {
        console.log(`    - ${student.firstName} ${student.lastName}: ${student.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ')}`);
      });
    } else {
      console.log(`  ❌ No students returned!`);
      console.log(`  Possible reasons:`);
      console.log(`    1. All students have all cards printed (isPrinted=true)`);
      console.log(`    2. No approved students in database`);
      console.log(`    3. Students don't have cardPrintAllowed=true`);
      console.log(`    4. Students don't have photoPath set`);
    }
    
    console.log('\nSTEP 2: Check for students with printed cards');
    // This would require another endpoint or direct DB query
    console.log('  (Backend can show this - check backend console)');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================
// FUNCTION 6: Simulate printing and check persistence
// ============================================================
async function testPrintPersistence(studentId) {
  console.log(`\n🧪 TESTING PRINT PERSISTENCE...\n`);
  
  try {
    const token = localStorage.getItem('token');
    
    // STEP 1: Mark as printed
    console.log('STEP 1: Calling mark-printed endpoint...');
    const markResponse = await fetch(`http://localhost:5000/api/student-approvals/mark-printed/${studentId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const markData = await markResponse.json();
    console.log(`✅ Mark-printed response: isPrinted = ${markData.data?.isPrinted}`);
    
    // STEP 2: Wait a moment
    console.log('\nSTEP 2: Waiting 1 second for DB sync...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // STEP 3: Refresh ready-for-printing query
    console.log('STEP 3: Refreshing ready-for-printing query...');
    const readyResponse = await fetch('http://localhost:5000/api/student-approvals/ready-for-printing?limit=100', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const readyData = await readyResponse.json();
    const studentFound = (readyData.data || []).find(s => s.id === studentId);
    
    if (!studentFound) {
      console.log(`✅ SUCCESS! Student NOT found in query (correctly filtered out)`);
      console.log('✅ isPrinted persistence working!');
    } else {
      console.log(`❌ FAIL! Student still in query (should be hidden)`);
      console.log(`  Card status: ${studentFound.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ')}`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================
// QUICK REFERENCE
// ============================================================
console.log(`
╔════════════════════════════════════════════════════════════╗
║        BROWSER CONSOLE DEBUGGING FUNCTIONS LOADED          ║
╠════════════════════════════════════════════════════════════╣
║                                                            ║
║  1️⃣ checkCardStatus()                                     ║
║     → Show students and their card print status            ║
║                                                            ║
║  2️⃣ countPrintedCards()                                   ║
║     → Count how many cards are printed vs unprinted       ║
║                                                            ║
║  3️⃣ testMarkPrinted(studentId)                           ║
║     → Test mark-printed endpoint                          ║
║     → Example: testMarkPrinted('abc-123-def')            ║
║                                                            ║
║  4️⃣ checkDashboardState()                                ║
║     → Check what students are shown on dashboard          ║
║                                                            ║
║  5️⃣ debugFilterLogic()                                    ║
║     → Debug the filter step-by-step                       ║
║                                                            ║
║  6️⃣ testPrintPersistence(studentId)                      ║
║     → Test if printed card stays hidden after "refresh"   ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝

USAGE:
------
1. Open this page: http://localhost:3000/dashboard/admission/card-printing
2. Open DevTools: Press F12
3. Go to Console tab
4. Copy-paste the functions above
5. Call them: checkCardStatus()

TESTING FLOW:
─────────────
1. checkCardStatus()
   → See what students appear in the dashboard
   
2. Print a card (click button on dashboard)

3. testPrintPersistence(studentId)
   → Verify the card was marked as printed
   → Verify query now excludes it

4. checkCardStatus() again
   → See the student is now hidden

`);
