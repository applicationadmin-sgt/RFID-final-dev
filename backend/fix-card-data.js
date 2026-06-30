const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixCardData() {
  try {
    console.log('\n=== FIXING CARD DATA ===\n');

    // Step 1: Find students with photos but no cards
    console.log('STEP 1: Creating cards for students with photos but no cards');
    const studentsWithPhotosNoCards = await prisma.studentDetails.findMany({
      where: {
        photoPath: { not: null },
        cards: { none: {} }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        photoPath: true
      }
    });

    console.log(`Found ${studentsWithPhotosNoCards.length} students\n`);

    for (const student of studentsWithPhotosNoCards) {
      try {
        const newCard = await prisma.card.create({
          data: {
            cardHolderType: 'student',
            studentId: student.id,
            isPrinted: false,
            status: 'active'
          }
        });
        console.log(`✅ Created card for ${student.firstName} ${student.lastName}`);
        console.log(`   Card ID: ${newCard.id.substring(0, 8)}...`);
        console.log(`   isPrinted: ${newCard.isPrinted}`);
      } catch (err) {
        console.error(`❌ Error creating card for ${student.firstName}: ${err.message}`);
      }
    }

    // Step 2: Update all cards for approved students to have isPrinted=false (to test workflow)
    console.log('\n\nSTEP 2: Setting isPrinted=false for cards of approved students');
    const approvedStudents = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved'
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        cardPrintAllowed: true,
        photoPath: true
      }
    });

    console.log(`Found ${approvedStudents.length} approved students\n`);

    for (const student of approvedStudents) {
      // Only reset isPrinted for students with photos and cardPrintAllowed
      if (student.photoPath && student.cardPrintAllowed) {
        try {
          const updated = await prisma.card.updateMany({
            where: {
              studentId: student.id,
              isPrinted: true // Only update cards that are marked as printed
            },
            data: {
              isPrinted: false
            }
          });

          if (updated.count > 0) {
            console.log(`✅ Reset ${updated.count} card(s) for ${student.firstName} ${student.lastName}`);
            console.log(`   isPrinted: false (ready for printing)`);
          }
        } catch (err) {
          console.error(`❌ Error updating cards for ${student.firstName}: ${err.message}`);
        }
      }
    }

    // Step 3: Verify the fix
    console.log('\n\nSTEP 3: Verifying the fix');
    const students = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved'
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        cardPrintAllowed: true,
        photoPath: true,
        cards: {
          select: {
            isPrinted: true
          }
        }
      }
    });

    console.log(`\nApproved students status:\n`);
    students.forEach((student, idx) => {
      const unprintedCards = student.cards.filter(c => c.isPrinted === false).length;
      console.log(`${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`   cardPrintAllowed: ${student.cardPrintAllowed}`);
      console.log(`   photoPath: ${student.photoPath ? 'YES' : 'NO'}`);
      console.log(`   Unprinted cards: ${unprintedCards}`);
      
      if (student.photoPath && student.cardPrintAllowed && unprintedCards > 0) {
        console.log(`   ✅ READY FOR PRINTING`);
      }
      console.log('');
    });

    console.log('\n✅ Fix complete!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

fixCardData();
