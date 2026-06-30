const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n=== VERIFYING isPrinted FALSE ISSUE ===\n');

    // 1. Get ALL cards with isPrinted values
    const allCards = await prisma.card.findMany({
      select: {
        id: true,
        isPrinted: true,
        status: true,
        studentDetails: {
          select: {
            id: true,
            firstName: true,
            dataEntryStatus: true,
            cardPrintAllowed: true,
            photoPath: true
          }
        }
      }
    });

    console.log(`📊 TOTAL CARDS IN DATABASE: ${allCards.length}\n`);
    
    const falseCards = allCards.filter(c => !c.isPrinted);
    const trueCards = allCards.filter(c => c.isPrinted);
    
    console.log(`Cards with isPrinted=FALSE: ${falseCards.length}`);
    console.log(`Cards with isPrinted=TRUE: ${trueCards.length}\n`);

    console.log('📍 CARDS WITH isPrinted=FALSE:');
    falseCards.forEach((c, i) => {
      console.log(`\n  ${i+1}. Card: ${c.id.substring(0,8)}...`);
      console.log(`     isPrinted: ${c.isPrinted}`);
      console.log(`     Status: ${c.status}`);
      if (c.studentDetails) {
        console.log(`     Student: ${c.studentDetails.firstName}`);
        console.log(`     Approved: ${c.studentDetails.dataEntryStatus}`);
        console.log(`     CardPrintAllowed: ${c.studentDetails.cardPrintAllowed}`);
        console.log(`     Photo: ${c.studentDetails.photoPath ? 'YES' : 'NO'}`);
      }
    });

    // 2. Test the exact API query
    console.log('\n\n=== TESTING API QUERY ===\n');
    
    const apiResult = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        OR: [
          { cards: { none: {} } },
          { 
            cards: {
              some: {
                isPrinted: false
              }
            }
          }
        ]
      },
      select: {
        id: true,
        firstName: true,
        cards: {
          where: {
            isPrinted: false
          },
          select: {
            id: true,
            isPrinted: true
          }
        }
      }
    });

    console.log(`Students returned by API query: ${apiResult.length}`);
    apiResult.forEach((s, i) => {
      console.log(`\n  ${i+1}. ${s.firstName}`);
      console.log(`     Unprinted cards: ${s.cards.length}`);
      s.cards.forEach(c => console.log(`       - ${c.id.substring(0,8)}... isPrinted=${c.isPrinted}`));
    });

    // 3. Check if cards are being created with correct isPrinted value
    console.log('\n\n=== CHECKING CARDS WITHOUT isPrinted FILTER ===\n');
    
    const allStudentCards = await prisma.card.findMany({
      where: {
        studentDetails: {
          dataEntryStatus: 'approved',
          cardPrintAllowed: true,
          photoPath: { not: null }
        }
      },
      select: {
        id: true,
        isPrinted: true,
        status: true,
        createdAt: true,
        studentDetails: {
          select: {
            firstName: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Cards for qualifying students: ${allStudentCards.length}`);
    allStudentCards.forEach((c, i) => {
      console.log(`  ${i+1}. ${c.studentDetails.firstName} - isPrinted: ${c.isPrinted} (created: ${c.createdAt})`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
})();
