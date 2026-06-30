// Simple debug script - no console output

async function debugStudentFilter() {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();

  try {
    // Count all students
    const allStudentsCount = await prisma.studentDetails.count();
    console.log('Total students:', allStudentsCount);

    // Count approved students
    const approvedCount = await prisma.studentDetails.count({
      where: { dataEntryStatus: 'approved' }
    });
    console.log('Approved students:', approvedCount);

    // Count approved with cardPrintAllowed
    const cardPrintAllowedCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true
      }
    });
    console.log('Approved + cardPrintAllowed=true:', cardPrintAllowedCount);

    // Count approved with photo
    const withPhotoCount = await prisma.studentDetails.count({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null }
      }
    });
    console.log('Approved + cardPrintAllowed + photo:', withPhotoCount);

    // Show one sample
    const sample = await prisma.studentDetails.findFirst({
      where: {
        dataEntryStatus: 'approved',
        cardPrintAllowed: true,
        photoPath: { not: null }
      },
      select: {
        firstName: true,
        lastName: true,
        registrationNo: true,
        cards: { select: { isPrinted: true } }
      }
    });
    console.log('Sample student:', sample);

  } finally {
    await prisma.$disconnect();
  }
}

debugStudentFilter();
