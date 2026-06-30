const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function linkStudent() {
  try {
    // First, let's see if there's any student with vimlesh@gmail.com email
    const existingStudent = await prisma.studentDetails.findFirst({
      where: { email: 'vimlesh@gmail.com' }
    });

    if (existingStudent) {
      // Update existing student
      const result = await prisma.studentDetails.update({
        where: { id: existingStudent.id },
        data: { userLoginId: '67e5a6da-3f71-427a-a1f0-cb7f65b4e9d4' }
      });
      console.log('Updated existing student record:', result);
    } else {
      // Get a section ID first
      const section = await prisma.section.findFirst();
      if (!section) {
        console.log('No sections found, cannot create student');
        return;
      }

      // Create new student record
      const result = await prisma.studentDetails.create({
        data: {
          userLoginId: '67e5a6da-3f71-427a-a1f0-cb7f65b4e9d4',
          studentId: 'STU12358',
          firstName: 'Vimlesh',
          lastName: 'Kumar',
          email: 'vimlesh@gmail.com',
          phone: '9876543210',
          rollNumber: 'STU12358',
          sectionId: section.id,
          currentSemester: 1
        }
      });
      console.log('Created new student record:', result);
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

linkStudent();