const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCardTableData() {
  try {
    console.log('\n=== CARD TABLE STRUCTURE AND DATA ===\n');

    // Step 1: Get ALL cards with their details
    console.log('STEP 1: Get ALL cards in database');
    const allCards = await prisma.card.findMany({
      select: {
        id: true,
        studentId: true,
        isPrinted: true,
        status: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Total cards in database: ${allCards.length}\n`);
    allCards.forEach((card, idx) => {
      console.log(`${idx + 1}. Card ID: ${card.id.substring(0, 8)}...`);
      console.log(`   studentId: ${card.studentId.substring(0, 8)}...`);
      console.log(`   isPrinted: ${card.isPrinted}`);
      console.log(`   status: ${card.status}`);
      console.log(`   createdAt: ${card.createdAt}`);
      console.log('');
    });

    // Step 2: Get students with their cards
    console.log('\n\nSTEP 2: Get ALL approved students with cards');
    const studentsWithCards = await prisma.studentDetails.findMany({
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
            id: true,
            isPrinted: true,
            status: true,
            createdAt: true
          }
        }
      }
    });

    console.log(`Total approved students: ${studentsWithCards.length}\n`);
    studentsWithCards.forEach((student, idx) => {
      console.log(`${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`   ID: ${student.id.substring(0, 8)}...`);
      console.log(`   cardPrintAllowed: ${student.cardPrintAllowed}`);
      console.log(`   photoPath: ${student.photoPath ? 'YES' : 'NO'}`);
      console.log(`   cards count: ${student.cards.length}`);
      student.cards.forEach((card, cidx) => {
        console.log(`     ${cidx + 1}. isPrinted: ${card.isPrinted}, status: ${card.status}`);
      });
      console.log('');
    });

    // Step 3: Check what ready-for-printing query returns
    console.log('\n\nSTEP 3: Simulate ready-for-printing query');
    const readyForPrinting = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        OR: [
          { cards: { none: {} } }, // No cards exist yet
          { 
            cards: {
              some: {
                isPrinted: false // At least one unprinted card exists
              }
            }
          }
        ]
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        cards: {
          select: {
            isPrinted: true
          }
        }
      }
    });

    console.log(`Students ready for printing: ${readyForPrinting.length}\n`);
    readyForPrinting.forEach((student, idx) => {
      const unprintedCount = student.cards.filter(c => c.isPrinted === false).length;
      console.log(`${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`   ID: ${student.id.substring(0, 8)}...`);
      console.log(`   Unprinted cards: ${unprintedCount}`);
      console.log(`   Total cards: ${student.cards.length}`);
      console.log('');
    });

    // Step 4: Check why dashboard might show 3
    console.log('\n\nSTEP 4: Check if there are students WITHOUT cardPrintAllowed=true');
    const allApprovedStudents = await prisma.studentDetails.findMany({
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

    console.log(`\nALL approved students (regardless of cardPrintAllowed): ${allApprovedStudents.length}`);
    allApprovedStudents.forEach((student, idx) => {
      console.log(`${idx + 1}. ${student.firstName} ${student.lastName}`);
      console.log(`   cardPrintAllowed: ${student.cardPrintAllowed}`);
      console.log(`   photoPath: ${student.photoPath ? 'YES' : 'NO'}`);
      console.log('');
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

checkCardTableData();
