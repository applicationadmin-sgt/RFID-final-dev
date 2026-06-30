const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n=== DEBUGGING isPrinted FILTER ISSUE ===\n');

    // 1. Get all students with approved status and cardPrintAllowed
    const allApprovedWithPrint = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true
      },
      select: {
        id: true,
        firstName: true,
        photoPath: true,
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
      orderBy: { firstName: 'asc' }
    });

    console.log(`📊 TOTAL with approved + cardPrintAllowed=true: ${allApprovedWithPrint.length}`);
    
    allApprovedWithPrint.forEach((s, idx) => {
      console.log(`\n  ${idx + 1}. ${s.firstName}`);
      console.log(`     Photo: ${s.photoPath ? '✅ YES' : '❌ NO'}`);
      console.log(`     Cards count: ${s.cards.length}`);
      
      if (s.cards.length > 0) {
        const unprinted = s.cards.filter(c => !c.isPrinted);
        const printed = s.cards.filter(c => c.isPrinted);
        console.log(`       - Unprinted: ${unprinted.length}`);
        console.log(`       - Printed: ${printed.length}`);
        s.cards.forEach(c => {
          console.log(`         Card: ${c.id.substring(0, 8)}... isPrinted=${c.isPrinted}`);
        });
      }
    });

    // 2. Get what the ready-for-printing filter should return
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
          where: { isPrinted: false },
          select: { id: true, isPrinted: true }
        }
      }
    });

    console.log(`\n\n✅ READY FOR PRINTING (should have isPrinted=false cards): ${readyForPrinting.length}`);
    readyForPrinting.forEach((s, idx) => {
      console.log(`  ${idx + 1}. ${s.firstName} - Unprinted cards: ${s.cards.length}`);
    });

    // 3. Check if there's a problem with NO cards
    const withNoCards = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        cards: {
          none: {}
        }
      },
      select: {
        id: true,
        firstName: true
      }
    });

    console.log(`\n\n⚠️  STUDENTS WITH NO CARDS AT ALL: ${withNoCards.length}`);
    withNoCards.forEach((s, idx) => {
      console.log(`  ${idx + 1}. ${s.firstName}`);
    });

    // 4. Check for students with ALL cards printed
    const allCardsPrinted = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        cards: {
          some: { isPrinted: true },
          none: { isPrinted: false }
        }
      },
      select: {
        id: true,
        firstName: true,
        cards: {
          select: { isPrinted: true }
        }
      }
    });

    console.log(`\n\n🖨️  STUDENTS WITH ALL CARDS PRINTED: ${allCardsPrinted.length}`);
    allCardsPrinted.forEach((s, idx) => {
      console.log(`  ${idx + 1}. ${s.firstName} - All ${s.cards.length} cards printed`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
})();
