// More detailed API inspection function
async function detailedApiInspection() {
  console.log('\n🔬 DETAILED API INSPECTION\n');
  
  try {
    const token = localStorage.getItem('token');
    const response = await fetch('http://localhost:5000/api/student-approvals/ready-for-printing?limit=100', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    console.log('📋 RAW API RESPONSE:');
    console.log(JSON.stringify(data, null, 2));
    
    console.log('\n\n📊 DETAILED BREAKDOWN:');
    console.log(`Success: ${data.success}`);
    console.log(`Data type: ${typeof data.data}`);
    console.log(`Data is array: ${Array.isArray(data.data)}`);
    console.log(`Data length: ${data.data?.length || 0}`);
    
    if (data.data && Array.isArray(data.data)) {
      data.data.forEach((student, idx) => {
        console.log(`\n\n🧑 STUDENT ${idx + 1}:`);
        console.log(`  Full object keys: ${Object.keys(student).join(', ')}`);
        console.log(`  First Name: ${student.firstName}`);
        console.log(`  Last Name: ${student.lastName}`);
        console.log(`  ID: ${student.id}`);
        console.log(`  Registration No: ${student.registrationNo}`);
        console.log(`  Data Entry Status: ${student.dataEntryStatus}`);
        console.log(`  Card Print Allowed: ${student.cardPrintAllowed}`);
        console.log(`  Photo Path: ${student.photoPath}`);
        console.log(`  Cards property exists: ${'cards' in student}`);
        console.log(`  Cards value: ${JSON.stringify(student.cards)}`);
        
        if (student.cards) {
          console.log(`  Cards is array: ${Array.isArray(student.cards)}`);
          console.log(`  Cards count: ${student.cards.length}`);
          student.cards.forEach((card, cidx) => {
            console.log(`    Card ${cidx + 1}:`);
            console.log(`      ID: ${card.id}`);
            console.log(`      isPrinted: ${card.isPrinted}`);
            console.log(`      status: ${card.status}`);
          });
        }
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  }
}

// Run it
detailedApiInspection();
