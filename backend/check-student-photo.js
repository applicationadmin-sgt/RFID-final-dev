const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkStudentPhoto() {
  try {
    // Find the student with registration number 544
    const student = await prisma.studentDetails.findFirst({
      where: { registrationNo: '544' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        registrationNo: true,
        photoPath: true,
        photo: true,
        photoS3Key: true
      }
    });

    console.log('Student found:', student);
    
    if (student) {
      console.log('\n=== Photo Fields ===');
      console.log('photoPath:', student.photoPath);
      console.log('photo:', student.photo);
      console.log('photoS3Key:', student.photoS3Key);
    } else {
      console.log('Student with registration number 544 not found');
    }

    // Also check all students with photos
    console.log('\n=== All Students with Photos ===');
    const studentsWithPhotos = await prisma.studentDetails.findMany({
      where: {
        OR: [
          { photoPath: { not: null } },
          { photo: { not: null } }
        ]
      },
      select: {
        registrationNo: true,
        firstName: true,
        lastName: true,
        photoPath: true,
        photo: true
      }
    });

    studentsWithPhotos.forEach(s => {
      console.log(`${s.registrationNo}: photoPath="${s.photoPath}", photo="${s.photo}"`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkStudentPhoto();
