const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n=== CHECKING ALL CARDS IN DATABASE ===\n');

    // Get ALL cards with their student details
    const allCards = await prisma.card.findMany({
      select: {
        id: true,
        isPrinted: true,
        status: true,
        createdAt: true,
        studentDetails: {
          select: {
            id: true,
            firstName: true,
            dataEntryStatus: true,
            cardPrintAllowed: true,
            photoPath: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`📊 TOTAL CARDS IN DATABASE: ${allCards.length}\n`);
    
    // Categorize by isPrinted
    const unprinted = allCards.filter(c => !c.isPrinted);
    const printed = allCards.filter(c => c.isPrinted);
    
    console.log(`✅ Cards with isPrinted=FALSE: ${unprinted.length}`);
    console.log(`🖨️  Cards with isPrinted=TRUE: ${printed.length}\n`);

    if (unprinted.length > 0) {
      console.log('📍 CARDS WITH isPrinted=FALSE (Should appear on dashboard):\n');
      unprinted.forEach((card, i) => {
        const student = card.studentDetails;
        console.log(`${i+1}. Card ID: ${card.id.substring(0,8)}...`);
        console.log(`   Student: ${student?.firstName || 'Unknown'}`);
        console.log(`   Status: Approved=${student?.dataEntryStatus === 'approved'}, CardPrintAllowed=${student?.cardPrintAllowed}, Photo=${student?.photoPath ? 'YES' : 'NO'}`);
        console.log(`   Should appear: ${student?.dataEntryStatus === 'approved' && student?.cardPrintAllowed && student?.photoPath ? '✅ YES' : '❌ NO'}`);
        console.log('');
      });
    } else {
      console.log('❌ NO CARDS WITH isPrinted=FALSE FOUND!');
    }

    // Now check what the API query returns
    console.log('\n=== TESTING API FILTER QUERY ===\n');
    
    const apiStudents = await prisma.studentDetails.findMany({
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
        dataEntryStatus: true,
        cards: {
          where: { isPrinted: false },
          select: { id: true, isPrinted: true }
        }
      }
    });

    console.log(`Students that API should return: ${apiStudents.length}`);
    apiStudents.forEach((s, i) => {
      console.log(`  ${i+1}. ${s.firstName} - Unprinted cards: ${s.cards.length}`);
    });

    // Check if ALL cards are printed
    if (printed.length > 0 && unprinted.length === 0) {
      console.log('\n⚠️  WARNING: ALL CARDS ARE MARKED AS PRINTED!');
      console.log('This is why nothing appears on dashboard.');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
