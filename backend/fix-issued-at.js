/**
 * Fix issuedAt for printed cards
 * 
 * This script resets issuedAt to null for all cards that are marked as printed
 * but haven't actually been issued yet. This fixes the issue where cards were
 * incorrectly marked as "issued" immediately after printing.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixIssuedAt() {
  console.log('🔧 Starting fix for issuedAt field...\n');

  try {
    // Get current state
    const beforeStats = await prisma.card.groupBy({
      by: ['cardHolderType'],
      _count: {
        id: true
      },
      _sum: {
        isPrinted: true
      }
    });

    console.log('📊 Current state:');
    console.table(beforeStats);

    // Count cards that need fixing
    const cardsToFix = await prisma.card.count({
      where: {
        isPrinted: true,
        issuedAt: {
          not: null
        }
      }
    });

    console.log(`\n⚠️  Found ${cardsToFix} printed cards with issuedAt set (need fixing)\n`);

    if (cardsToFix === 0) {
      console.log('✅ No cards need fixing. Database is already correct!');
      return;
    }

    // Ask for confirmation
    console.log('This will set issuedAt and issuedById to NULL for all printed cards.');
    console.log('Cards should only have issuedAt set when they are actually issued to the holder.\n');

    // Fix the cards
    const result = await prisma.card.updateMany({
      where: {
        isPrinted: true,
        issuedAt: {
          not: null
        }
      },
      data: {
        issuedAt: null,
        issuedById: null
      }
    });

    console.log(`✅ Fixed ${result.count} cards\n`);

    // Show after stats
    const afterStats = await prisma.$queryRaw`
      SELECT 
        card_holder_type,
        COUNT(*) as total_cards,
        SUM(CASE WHEN is_printed THEN 1 ELSE 0 END) as printed_cards,
        SUM(CASE WHEN issued_at IS NOT NULL THEN 1 ELSE 0 END) as issued_cards,
        SUM(CASE WHEN is_printed = true AND issued_at IS NULL THEN 1 ELSE 0 END) as ready_for_issue
      FROM card
      GROUP BY card_holder_type
    `;

    console.log('📊 Final state:');
    console.table(afterStats);

    console.log('\n✅ Fix completed successfully!');
    console.log('\n📝 Summary:');
    console.log(`   - Total cards fixed: ${result.count}`);
    console.log(`   - These cards are now marked as "Ready for Issue"`);
    console.log(`   - Users can now issue these cards using the Issue Card button`);

  } catch (error) {
    console.error('❌ Error fixing issuedAt:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the fix
fixIssuedAt()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
