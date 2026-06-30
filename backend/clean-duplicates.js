// Script to remove duplicate phone numbers, keeping the first entry
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanDuplicates() {
  try {
    // For user_login
    await prisma.$executeRaw`
      DELETE FROM user_login
      WHERE id IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (PARTITION BY phone ORDER BY created_at) as rn
          FROM user_login
          WHERE phone IS NOT NULL
        ) t WHERE rn > 1
      );
    `;

    // For student_details
    await prisma.$executeRaw`
      DELETE FROM student_details
      WHERE id IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (PARTITION BY phone ORDER BY created_at) as rn
          FROM student_details
          WHERE phone IS NOT NULL
        ) t WHERE rn > 1
      );
    `;

    console.log('Duplicates removed');
  } catch (error) {
    console.error('Error cleaning duplicates:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanDuplicates();