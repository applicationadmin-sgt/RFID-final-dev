const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function resetTestData() {
  try {
    console.log('\n=== RESETTING TEST DATA ===\n');

    // Get the first student
    const student = await prisma.studentDetails.findFirst({
      where: { firstName: 'Pawan' }
    });

    if (!student) {
      console.log('❌ No student found');
      return;
    }

    console.log(`Found student: ${student.firstName} ${student.lastName}`);
    console.log(`Student ID: ${student.id}\n`);

    // Get their first card
    const card = await prisma.card.findFirst({
      where: { studentId: student.id }
    });

    if (!card) {
      console.log('❌ No card found for student');
      return;
    }

    console.log(`Found card: ${card.id.substring(0, 8)}...`);
    console.log(`Current isPrinted: ${card.isPrinted}`);
    console.log(`Current status: ${card.status}\n`);

    // Update the card to isPrinted=false
    console.log('Updating card to isPrinted=false...');
    const updated = await prisma.card.update({
      where: { id: card.id },
      data: { isPrinted: false }
    });

    console.log(`✅ Card updated!`);
    console.log(`   isPrinted: ${updated.isPrinted}`);
    console.log(`   Updated at: ${updated.updatedAt}`);

    // Verify the change
    console.log('\n\nVerifying the change...');
    const allCards = await prisma.card.findMany({
      select: {
        id: true,
        studentId: true,
        isPrinted: true
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Total cards: ${allCards.length}`);
    allCards.forEach(c => {
      console.log(`  Card ${c.studentId.substring(0, 8)}... → isPrinted: ${c.isPrinted}`);
    });

    console.log('\n✅ Reset complete!');
    console.log('Now refresh the dashboard and run: checkCardStatus()');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

resetTestData();
