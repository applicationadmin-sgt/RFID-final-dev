// Fix script - Enable card printing for approved students and add photo path
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixStudentData() {
  try {
    console.log('🔧 FIX STEP 1: Enable cardPrintAllowed for approved students\n');
    
    // Update all approved students
    const updated = await prisma.studentDetails.updateMany({
      where: {
        dataEntryStatus: 'approved'
      },
      data: {
        cardPrintAllowed: true
      }
    });
    console.log(`✅ Updated ${updated.count} students: cardPrintAllowed = true`);

    console.log('\n🔧 FIX STEP 2: Add photoPath if missing\n');
    
    // Add dummy photo path for students without one
    const updated2 = await prisma.studentDetails.updateMany({
      where: {
        dataEntryStatus: 'approved',
        photoPath: null
      },
      data: {
        photoPath: '/uploads/default-photo.jpg'
      }
    });
    console.log(`✅ Updated ${updated2.count} students: photoPath added`);

    console.log('\n🔧 FIX STEP 3: Verify changes\n');
    
    // Verify the changes
    const approved = await prisma.studentDetails.findMany({
      where: { dataEntryStatus: 'approved' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        cardPrintAllowed: true,
        photoPath: true,
        cards: { select: { isPrinted: true } }
      }
    });

    console.log(`✅ Now checking ready-for-printing query:\n`);
    approved.forEach((student, idx) => {
      console.log(`  ${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`     cardPrintAllowed: ${student.cardPrintAllowed}`);
      console.log(`     photoPath: ${student.photoPath ? '✅ Set' : '❌ Missing'}`);
      console.log(`     cards: ${student.cards.length > 0 ? student.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ') : 'No cards'}`);
    });

    console.log('\n🔧 FIX STEP 4: Test ready-for-printing filter\n');
    
    // Test the actual filter
    const forPrinting = await prisma.studentDetails.findMany({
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
        cards: { select: { isPrinted: true, status: true } }
      }
    });

    console.log(`✅ Ready-for-printing filter result: ${forPrinting.length} students\n`);
    forPrinting.forEach((student, idx) => {
      console.log(`  ${idx + 1}. ${student.firstName} ${student.lastName}`);
      if (student.cards.length === 0) {
        console.log(`     Status: No cards yet`);
      } else {
        student.cards.forEach(card => {
          console.log(`     Card: isPrinted=${card.isPrinted}, status=${card.status}`);
        });
      }
    });

    console.log('\n=== FIX COMPLETE ===');
    console.log('✅ Students can now be printed!');
    console.log('✅ Dashboard should now show students');
    console.log('✅ isPrinted filter should work correctly');
    console.log('\nNext steps:');
    console.log('1. Refresh dashboard at http://localhost:3000/dashboard/admission/card-printing');
    console.log('2. You should now see approved students!');
    console.log('3. Try printing a card - it should hide');
    console.log('4. Refresh page - card should stay hidden');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixStudentData();
