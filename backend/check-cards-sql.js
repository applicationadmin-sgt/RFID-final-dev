const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    // Use raw SQL to check cards
    const cards = await prisma.$queryRaw`
      SELECT 
        c.id,
        c.is_printed,
        c.status,
        sd.first_name,
        sd.data_entry_status,
        sd.card_print_allowed,
        sd.photo_path
      FROM card c
      LEFT JOIN student_details sd ON c.student_id = sd.id
      ORDER BY c.created_at DESC
    `;

    console.log('\n=== ALL CARDS IN DATABASE ===\n');
    console.log('Total cards:', cards.length);
    
    const unprintedCards = cards.filter(c => c.is_printed === false);
    const printedCards = cards.filter(c => c.is_printed === true);

    console.log('\n✅ Cards with is_printed=FALSE:', unprintedCards.length);
    console.log('🖨️  Cards with is_printed=TRUE:', printedCards.length);

    if (unprintedCards.length > 0) {
      console.log('\n📍 UNPRINTED CARDS:\n');
      unprintedCards.forEach((c, i) => {
        console.log(`${i+1}. ${c.first_name} (${c.status})`);
        console.log(`   is_printed: ${c.is_printed}`);
        console.log(`   approved: ${c.data_entry_status === 'approved'}`);
        console.log(`   cardPrintAllowed: ${c.card_print_allowed}`);
        console.log(`   hasPhoto: ${c.photo_path ? 'YES' : 'NO'}`);
        const shouldShow = c.data_entry_status === 'approved' && c.card_print_allowed && c.photo_path;
        console.log(`   Should show: ${shouldShow ? '✅ YES' : '❌ NO'}\n`);
      });
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
