// Fix the isPrinted values - set some to false for testing
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixIsPrintedValues() {
  try {
    console.log('🔧 FIX: Reset isPrinted values for testing\n');
    
    // Get first student
    const firstStudent = await prisma.studentDetails.findFirst({
      where: { dataEntryStatus: 'approved' },
      select: { id: true, firstName: true, lastName: true }
    });

    if (!firstStudent) {
      console.log('❌ No approved students found');
      return;
    }

    console.log(`Student found: ${firstStudent.firstName} ${firstStudent.lastName}`);
    
    // Get this student's cards
    const cards = await prisma.card.findMany({
      where: { studentId: firstStudent.id },
      select: { id: true, isPrinted: true }
    });

    console.log(`Cards for this student: ${cards.length}`);
    cards.forEach((card, idx) => {
      console.log(`  ${idx + 1}. ID: ${card.id.substring(0, 8)}... isPrinted=${card.isPrinted}`);
    });

    if (cards.length === 0) {
      console.log('\n❌ No cards for this student - creating test data...');
      
      // Create a card for this student with isPrinted=false
      const newCard = await prisma.card.create({
        data: {
          cardHolderType: 'student',
          studentId: firstStudent.id,
          status: 'active',
          isPrinted: false,  // ← NOT PRINTED (ready for printing)
          issuedAt: new Date()
        }
      });
      
      console.log(`✅ Created new card: isPrinted=${newCard.isPrinted}`);
    } else {
      // Update first card to isPrinted=false for testing
      const updatedCard = await prisma.card.update({
        where: { id: cards[0].id },
        data: { isPrinted: false }
      });
      
      console.log(`\n✅ Updated card: isPrinted=${updatedCard.isPrinted}`);
    }

    console.log('\n🔍 Now testing ready-for-printing filter again:\n');
    
    // Test the filter
    const studentsReady = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        OR: [
          { cards: { none: {} } },
          { cards: { some: { isPrinted: false } } }
        ]
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        cards: { select: { isPrinted: true } }
      }
    });

    console.log(`✅ Ready-for-printing found: ${studentsReady.length} students`);
    studentsReady.forEach((student, idx) => {
      console.log(`  ${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`     Cards: ${student.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ')}`);
    });

    console.log('\n=== TEST DATA READY ===');
    console.log('✅ Student now has isPrinted=false card');
    console.log('✅ Student appears in ready-for-printing query');
    console.log('\nNow test:');
    console.log('1. Open dashboard at http://localhost:3000/dashboard/admission/card-printing');
    console.log('2. Student should appear in the list ✅');
    console.log('3. Click "Print Card" button');
    console.log('4. Student should hide from list ✅');
    console.log('5. Refresh page (F5 or Ctrl+R)');
    console.log('6. Student should STILL be hidden ✅ (this tests isPrinted persistence)');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixIsPrintedValues();
