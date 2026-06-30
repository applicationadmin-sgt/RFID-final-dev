const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function linkExistingStudents() {
  console.log('🔗 Starting to link existing students with user login accounts...');
  
  try {
    // Find students without userLoginId
    const studentsWithoutLogin = await prisma.studentDetails.findMany({
      where: {
        userLoginId: null,
        isActive: true // Only link active students
      },
      select: {
        id: true,
        studentId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        registrationNo: true
      }
    });

    console.log(`📊 Found ${studentsWithoutLogin.length} students without linked user login accounts`);

    if (studentsWithoutLogin.length === 0) {
      console.log('✅ All students already have linked user login accounts');
      return;
    }

    let linked = 0;
    let errors = 0;

    for (const student of studentsWithoutLogin) {
      try {
        console.log(`🔄 Processing student: ${student.firstName} ${student.lastName || ''} (${student.registrationNo})`);
        
        // Check if UserLogin already exists for this student
        const existingLogin = await prisma.userLogin.findFirst({
          where: {
            OR: [
              { uid: student.studentId },
              { email: student.email }
            ]
          }
        });

        let userLogin;

        if (existingLogin) {
          console.log(`   📍 Found existing user login for ${student.registrationNo}, linking...`);
          userLogin = existingLogin;
        } else {
          console.log(`   🆕 Creating new user login for ${student.registrationNo}...`);
          
          // Create new UserLogin account
          const hashedPassword = await bcrypt.hash(student.phone || 'student123', 10);
          
          userLogin = await prisma.userLogin.create({
            data: {
              uid: student.studentId,
              email: student.email,
              phone: student.phone,
              passwordHash: hashedPassword,
              role: 'student',
              status: 'inactive' // Will be activated when photo is uploaded
            }
          });
        }

        // Link the student to the UserLogin account
        await prisma.studentDetails.update({
          where: { id: student.id },
          data: { userLoginId: userLogin.id }
        });

        console.log(`   ✅ Successfully linked ${student.registrationNo} to user login account`);
        linked++;

      } catch (error) {
        console.error(`   ❌ Error linking ${student.registrationNo}:`, error.message);
        errors++;
      }
    }

    console.log(`\n📈 Summary:`);
    console.log(`   ✅ Successfully linked: ${linked} students`);
    console.log(`   ❌ Errors: ${errors} students`);
    console.log(`🎉 Linking process completed!`);

  } catch (error) {
    console.error('❌ Fatal error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
linkExistingStudents();