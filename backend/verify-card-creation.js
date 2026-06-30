const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function verifyCardCreation() {
  try {
    console.log('\n=== VERIFYING CARD CREATION AFTER PHOTO UPLOAD ===\n');

    // Get all students with their photos and cards
    const students = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved'
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        photoPath: true,
        photoCapturedAt: true,
        cardPrintAllowed: true,
        cards: {
          select: {
            id: true,
            isPrinted: true,
            status: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { photoCapturedAt: 'desc' }
    });

    console.log(`Total approved students: ${students.length}\n`);

    students.forEach((student, idx) => {
      console.log(`${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`   Photo uploaded: ${student.photoPath ? 'YES' : 'NO'}`);
      if (student.photoPath) {
        console.log(`   Photo captured at: ${student.photoCapturedAt}`);
      }
      console.log(`   cardPrintAllowed: ${student.cardPrintAllowed}`);
      console.log(`   Cards: ${student.cards.length}`);
      
      if (student.cards.length === 0) {
        console.log(`   ⚠️  NO CARD RECORD - Should be created when photo is uploaded!`);
      } else {
        student.cards.forEach((card, cidx) => {
          console.log(`     ${cidx + 1}. isPrinted: ${card.isPrinted}, status: ${card.status}, createdAt: ${card.createdAt}`);
        });
      }
      console.log('');
    });

    // Summary
    console.log('\n=== SUMMARY ===');
    const withPhotos = students.filter(s => s.photoPath).length;
    const withCards = students.filter(s => s.cards.length > 0).length;
    const readyForPrinting = students.filter(s => 
      s.photoPath && 
      s.cardPrintAllowed && 
      s.cards.some(c => c.isPrinted === false)
    ).length;

    console.log(`Students with photos: ${withPhotos}`);
    console.log(`Students with cards: ${withCards}`);
    console.log(`Students ready for printing: ${readyForPrinting}`);

    if (withPhotos > withCards) {
      console.log(`\n⚠️  WARNING: ${withPhotos - withCards} students have photos but no card records!`);
      console.log('These students need card records to appear in ready-for-printing list.');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verifyCardCreation();
