// Debug script to check isPrinted implementation
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugIsPrinted() {
  try {
    console.log('\n=== STEP 1: Check if is_printed column exists ===');
    const columnCheck = await prisma.$queryRaw`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns 
      WHERE table_name = 'card' AND column_name = 'is_printed'
    `;
    
    if (columnCheck.length === 0) {
      console.log('❌ PROBLEM: is_printed column NOT FOUND in Card table');
      console.log('This is likely the root cause - column doesn\'t exist!');
    } else {
      console.log('✅ Column EXISTS:');
      console.log(columnCheck);
    }

    console.log('\n=== STEP 2: Count cards by isPrinted status ===');
    const cardCounts = await prisma.$queryRaw`
      SELECT 
        "is_printed",
        COUNT(*) as count
      FROM "card"
      GROUP BY "is_printed"
    `;
    
    console.log('Cards by isPrinted status:');
    cardCounts.forEach(row => {
      console.log(`  isPrinted = ${row.is_printed}: ${row.count} cards`);
    });

    console.log('\n=== STEP 3: Show sample cards ===');
    const sampleCards = await prisma.$queryRaw`
      SELECT id, "student_id", "is_printed", status, "created_at"
      FROM "card"
      LIMIT 5
    `;
    
    console.log('Sample cards:');
    sampleCards.forEach((card, idx) => {
      console.log(`  ${idx + 1}. ID: ${card.id.substring(0, 8)}... | Student: ${card.student_id?.substring(0, 8) || 'null'}... | isPrinted: ${card.is_printed} | Status: ${card.status}`);
    });

    console.log('\n=== STEP 4: Test Prisma query with isPrinted filter ===');
    const studentsWithUnprintedCards = await prisma.studentDetails.findMany({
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
        registrationNo: true,
        cards: {
          select: {
            id: true,
            isPrinted: true,
            status: true
          }
        }
      },
      take: 5
    });

    console.log(`Found ${studentsWithUnprintedCards.length} students with unprinted cards:`);
    studentsWithUnprintedCards.forEach((student, idx) => {
      console.log(`  ${idx + 1}. ${student.firstName} ${student.lastName} (${student.registrationNo})`);
      console.log(`     Cards: ${student.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ') || 'No cards'}`);
    });

    console.log('\n=== STEP 5: Check all students regardless of isPrinted ===');
    const allApprovedStudents = await prisma.studentDetails.findMany({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        registrationNo: true,
        cards: {
          select: {
            id: true,
            isPrinted: true,
            status: true
          }
        }
      },
      take: 5
    });

    console.log(`\nTotal approved students: ${allApprovedStudents.length}`);
    console.log('All approved students (no filter):');
    allApprovedStudents.forEach((student, idx) => {
      console.log(`  ${idx + 1}. ${student.firstName} ${student.lastName} (${student.registrationNo})`);
      console.log(`     Cards: ${student.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ') || 'No cards'}`);
    });

    console.log('\n=== STEP 6: Check if isPrinted is recognized in Prisma types ===');
    const cardModel = await prisma.card.findFirst();
    if (cardModel) {
      console.log('✅ Card model has these properties:');
      console.log('  ', Object.keys(cardModel).sort());
      if (cardModel.hasOwnProperty('isPrinted')) {
        console.log('✅ isPrinted property EXISTS:', cardModel.isPrinted);
      } else {
        console.log('❌ isPrinted property NOT FOUND - This is a problem!');
      }
    }

    console.log('\n=== SUMMARY ===');
    console.log('✅ If you see: isPrinted values in the card sample, isPrinted in queries');
    console.log('❌ If you see: is_printed column not found, isPrinted property missing');
    console.log('\nPossible issues:');
    console.log('1. Column doesn\'t exist in database');
    console.log('2. Prisma client not regenerated');
    console.log('3. Migration not applied');
    console.log('4. Query filter using wrong field name');

  } catch (error) {
    console.error('❌ Error during debugging:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

debugIsPrinted();
