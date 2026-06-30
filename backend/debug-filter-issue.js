const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugFilterIssue() {
  try {
    console.log('\n=== DEBUGGING READY-FOR-PRINTING FILTER ===\n');

    // Step 1: Check all students
    console.log('STEP 1: All students in database');
    const allStudents = await prisma.studentDetails.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        dataEntryStatus: true,
        cardPrintAllowed: true,
        photoPath: true
      }
    });

    console.log(`Total students: ${allStudents.length}`);
    allStudents.forEach(s => {
      console.log(`  ${s.firstName} ${s.lastName}`);
      console.log(`    dataEntryStatus: ${s.dataEntryStatus}`);
      console.log(`    cardPrintAllowed: ${s.cardPrintAllowed}`);
      console.log(`    photoPath: ${s.photoPath}`);
    });

    // Step 2: Check all cards
    console.log('\n\nSTEP 2: All cards in database');
    const allCards = await prisma.card.findMany({
      select: {
        id: true,
        studentId: true,
        isPrinted: true,
        status: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Total cards: ${allCards.length}`);
    allCards.forEach(c => {
      console.log(`  Card ${c.id.substring(0, 8)}...`);
      console.log(`    studentId: ${c.studentId}`);
      console.log(`    isPrinted: ${c.isPrinted}`);
      console.log(`    status: ${c.status}`);
    });

    // Step 3: Check approved students
    console.log('\n\nSTEP 3: Approved students');
    const approvedStudents = await prisma.studentDetails.findMany({
      where: { dataEntryStatus: 'approved' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        cardPrintAllowed: true,
        photoPath: true
      }
    });

    console.log(`Approved students: ${approvedStudents.length}`);
    approvedStudents.forEach(s => {
      console.log(`  ${s.firstName} ${s.lastName}`);
      console.log(`    cardPrintAllowed: ${s.cardPrintAllowed}`);
      console.log(`    photoPath: ${s.photoPath}`);
    });

    // Step 4: Check approved + cardPrintAllowed
    console.log('\n\nSTEP 4: Approved students with cardPrintAllowed=true');
    const readyForPrinting = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        photoPath: true,
        cards: {
          select: {
            id: true,
            isPrinted: true,
            status: true
          }
        }
      }
    });

    console.log(`Students ready for printing: ${readyForPrinting.length}`);
    readyForPrinting.forEach(s => {
      console.log(`  ${s.firstName} ${s.lastName}`);
      console.log(`    photoPath: ${s.photoPath}`);
      console.log(`    cards: ${s.cards.length}`);
      s.cards.forEach(c => {
        console.log(`      - isPrinted: ${c.isPrinted}, status: ${c.status}`);
      });
    });

    // Step 5: Filter by isPrinted=false
    console.log('\n\nSTEP 5: Filter students with at least one isPrinted=false card');
    const withUnprintedCards = readyForPrinting.filter(student => {
      // If no cards, include
      if (student.cards.length === 0) return true;
      
      // If any card has isPrinted=false, include
      return student.cards.some(c => c.isPrinted === false);
    });

    console.log(`Final result: ${withUnprintedCards.length} students`);
    withUnprintedCards.forEach(s => {
      const unprintedCount = s.cards.filter(c => c.isPrinted === false).length;
      console.log(`  ${s.firstName} ${s.lastName} - ${unprintedCount} unprinted cards`);
    });

    // Step 6: Check the exact SQL that should run
    console.log('\n\nSTEP 6: Check what the backend should query');
    console.log(`
The backend ready-for-printing endpoint should return students where:
  ✓ dataEntryStatus = 'approved'
  ✓ cardPrintAllowed = true
  ✓ photoPath is not null
  ✓ Student has no cards OR at least one card with isPrinted = false
    `);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

debugFilterIssue();
