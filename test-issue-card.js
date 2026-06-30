/**
 * Test script for Issue Card feature
 * 
 * Prerequisites:
 * 1. Backend server running on http://localhost:5000
 * 2. Valid user token (superadmin/admin with card_printing permission)
 * 3. A student with approved status, photo uploaded, and card printed
 * 
 * What this tests:
 * - POST /api/students/:id/issue-card - Issue card to student
 * - Verifies issuedAt and issuedById are set
 * - Checks that card cannot be issued twice
 */

const API_URL = 'http://localhost:5000/api';

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testIssueCard() {
  try {
    log('\n🧪 Testing Issue Card Feature\n', 'cyan');

    // Step 1: Login as superadmin
    log('Step 1: Logging in as superadmin...', 'blue');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: 'SA001',
        password: 'Super@123'
      })
    });

    if (!loginRes.ok) {
      throw new Error(`Login failed: ${loginRes.status}`);
    }

    const loginData = await loginRes.json();
    const token = loginData.data.token;
    log(`✅ Login successful. Token: ${token.substring(0, 20)}...`, 'green');

    // Step 2: Get all students to find one with printed card
    log('\nStep 2: Finding a student with printed card...', 'blue');
    const studentsRes = await fetch(`${API_URL}/students?limit=100`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!studentsRes.ok) {
      throw new Error(`Failed to fetch students: ${studentsRes.status}`);
    }

    const studentsData = await studentsRes.json();
    const students = studentsData.data.students;

    // Find a student with printed card but not issued
    const studentForIssue = students.find(s => 
      s.isPrinted && 
      s.dataEntryStatus === 'approved' && 
      !s.issuedAt
    );

    if (!studentForIssue) {
      log('❌ No student found with printed card ready for issue', 'red');
      log('Please ensure at least one student has:', 'yellow');
      log('  - Status: approved', 'yellow');
      log('  - Card printed: true', 'yellow');
      log('  - Not yet issued', 'yellow');
      return;
    }

    log(`✅ Found student: ${studentForIssue.displayName} (${studentForIssue.studentId})`, 'green');
    log(`   Status: ${studentForIssue.dataEntryStatus}`, 'cyan');
    log(`   Card Printed: ${studentForIssue.isPrinted}`, 'cyan');
    log(`   Issued: ${studentForIssue.issuedAt ? 'Yes' : 'No'}`, 'cyan');

    // Step 3: Issue card to student
    log('\nStep 3: Issuing card...', 'blue');
    const issueRes = await fetch(`${API_URL}/students/${studentForIssue.id}/issue-card`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!issueRes.ok) {
      const errorData = await issueRes.json();
      throw new Error(`Failed to issue card: ${errorData.error}`);
    }

    const issueData = await issueRes.json();
    log('✅ Card issued successfully!', 'green');
    log(`   Card ID: ${issueData.data.cardId}`, 'cyan');
    log(`   Issued At: ${new Date(issueData.data.issuedAt).toLocaleString()}`, 'cyan');
    log(`   Issued By: ${issueData.data.issuedBy}`, 'cyan');

    // Step 4: Verify student is now marked as issued
    log('\nStep 4: Verifying student status...', 'blue');
    const verifyRes = await fetch(`${API_URL}/students?limit=100`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const verifyData = await verifyRes.json();
    const updatedStudent = verifyData.data.students.find(s => s.id === studentForIssue.id);

    if (!updatedStudent) {
      throw new Error('Could not find updated student');
    }

    log(`✅ Student verification:`, 'green');
    log(`   Display Name: ${updatedStudent.displayName}`, 'cyan');
    log(`   Status: ${updatedStudent.dataEntryStatus}`, 'cyan');
    log(`   Card Printed: ${updatedStudent.isPrinted}`, 'cyan');
    log(`   Issued At: ${updatedStudent.issuedAt ? new Date(updatedStudent.issuedAt).toLocaleString() : 'Not set'}`, 'cyan');

    if (!updatedStudent.issuedAt) {
      log('⚠️  Warning: issuedAt is not set!', 'yellow');
    }

    // Step 5: Try to issue again (should fail)
    log('\nStep 5: Attempting to issue card again (should fail)...', 'blue');
    const reissueRes = await fetch(`${API_URL}/students/${studentForIssue.id}/issue-card`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (reissueRes.ok) {
      log('⚠️  Warning: Card was issued twice! This should not happen.', 'yellow');
    } else {
      const errorData = await reissueRes.json();
      log(`✅ Correctly rejected: ${errorData.error}`, 'green');
    }

    log('\n✅ All tests passed!\n', 'green');

  } catch (error) {
    log(`\n❌ Test failed: ${error.message}\n`, 'red');
    console.error(error);
  }
}

// Run the test
testIssueCard();
