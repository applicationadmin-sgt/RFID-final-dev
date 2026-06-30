const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n=== ENABLING cardPrintAllowed FOR UNPRINTED CARDS ===\n');

    // Get all students with unprinted cards
    const studentsWithUnprintedCards = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cards: {
          some: {
            isPrinted: false
          }
        }
      },
      select: {
        id: true,
        firstName: true,
        cardPrintAllowed: true,
        photoPath: true,
        cards: {
          where: { isPrinted: false },
          select: { isPrinted: true }
        }
      }
    });

    console.log(`Students with unprinted cards: ${studentsWithUnprintedCards.length}\n`);

    // Enable cardPrintAllowed for all of them
    let updated = 0;
    for (const student of studentsWithUnprintedCards) {
      if (!student.cardPrintAllowed) {
        await prisma.studentDetails.update({
          where: { id: student.id },
          data: { cardPrintAllowed: true }
        });
        console.log(`✅ Enabled cardPrintAllowed for ${student.firstName}`);
        updated++;
      }
    }

    console.log(`\n📊 Updated: ${updated} students`);

    // Now verify
    const readyForPrinting = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        cards: {
          some: {
            isPrinted: false
          }
        }
      },
      select: {
        id: true,
        firstName: true,
        cards: {
          where: { isPrinted: false }
        }
      }
    });

    console.log(`\n✅ Students ready for printing: ${readyForPrinting.length}`);
    readyForPrinting.forEach((s, i) => {
      console.log(`  ${i+1}. ${s.firstName} - Unprinted cards: ${s.cards.length}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
