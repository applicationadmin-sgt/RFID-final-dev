// Debug script to check StudentDetails and why filter returns 0
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugStudentFilter() {
  try {
    console.log('\n=== DEBUG: Why are no approved students returned? ===\n');

    // STEP 1: Check total students
    console.log('STEP 1: Count all students');
    const allStudentsCount = await prisma.studentDetails.count();
    console.log(`  Total students: ${allStudentsCount}`);

    // STEP 2: Check approved students
    console.log('\nSTEP 2: Count approved students');
    const approvedCount = await prisma.studentDetails.count({
      where: { dataEntryStatus: 'approved' }
    });
    console.log(`  Total approved: ${approvedCount}`);

    // STEP 3: Check approved with cardPrintAllowed
    console.log('\nSTEP 3: Count approved with cardPrintAllowed = true');
    const cardPrintAllowedCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true
      }
    });
    console.log(`  Total with cardPrintAllowed=true: ${cardPrintAllowedCount}`);

    // STEP 4: Check approved with photo
    console.log('\nSTEP 4: Count approved with photo path NOT NULL');
    const withPhotoCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null }
      }
    });
    console.log(`  Total with photo: ${withPhotoCount}`);

    // STEP 5: Show sample of approved students
    console.log('\nSTEP 5: Show sample approved students (no card filter)');
    const sampleApproved = await prisma.studentDetails.findMany({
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
        dataEntryStatus: true,
        cardPrintAllowed: true,
        photoPath: true,
        cards: {
          select: {
            id: true,
            isPrinted: true,
            status: true
          }
        }
      },
      take: 10
    });

    console.log(`  Found ${sampleApproved.length} students:`);
    sampleApproved.forEach((student, idx) => {
      console.log(`    ${idx + 1}. ${student.firstName} ${student.lastName} (${student.registrationNo})`);
      console.log(`       Status: ${student.dataEntryStatus}, Photo: ${student.photoPath ? '✅' : '❌'}`);
      console.log(`       Cards: ${student.cards.length > 0 ? student.cards.map(c => `isPrinted=${c.isPrinted}`).join(', ') : 'No cards'}`);
    });

    // STEP 6: Check the filter condition step by step
    console.log('\nSTEP 6: Test the OR condition from ready-for-printing filter');
    
    console.log('\n  Condition 1: Students with NO cards (cards: { none: {} })');
    const noCardsCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        cards: { none: {} }
      }
    });
    console.log(`    Count: ${noCardsCount}`);

    console.log('\n  Condition 2: Students with AT LEAST ONE unprinted card (cards: { some: { isPrinted: false } })');
    const unprintedCardsCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        cards: { some: { isPrinted: false } }
      }
    });
    console.log(`    Count: ${unprintedCardsCount}`);

    console.log('\n  Combined with OR:');
    const combinedCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null },
        OR: [
          { cards: { none: {} } },
          { cards: { some: { isPrinted: false } } }
        ]
      }
    });
    console.log(`    Count: ${combinedCount}`);

    // STEP 7: Check what's in the cards table for these students
    console.log('\nSTEP 7: Check cards for approved students');
    const cardsForApprovedStudents = await prisma.$queryRaw`
      SELECT 
        sd.id,
        sd."firstName",
        sd."lastName",
        c.id as card_id,
        c."is_printed",
        c.status
      FROM "student_details" sd
      LEFT JOIN "card" c ON sd.id = c."student_id"
      WHERE sd."data_entry_status" = 'approved'
        AND sd."card_print_allowed" = true
        AND sd."photo_path" IS NOT NULL
      LIMIT 20
    `;
    
    console.log(`  Found ${cardsForApprovedStudents.length} rows:`);
    cardsForApprovedStudents.forEach((row, idx) => {
      const cardInfo = row.card_id ? `Card isPrinted=${row.is_printed}` : 'No card';
      console.log(`    ${idx + 1}. ${row.firstName} ${row.lastName} | ${cardInfo}`);
    });

    // STEP 8: Summary
    console.log('\n=== SUMMARY ===');
    console.log(`✅ is_printed column exists in database`);
    console.log(`✅ isPrinted property recognized in Prisma`);
    console.log(`❌ No approved students found with the filter`);
    console.log(`\nPossible reasons:`);
    console.log(`1. No students have dataEntryStatus = 'approved'`);
    console.log(`2. No students have cardPrintAllowed = true`);
    console.log(`3. No students have photoPath NOT NULL`);
    console.log(`4. Or all approved students have cards with isPrinted = true`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

debugStudentFilter();
