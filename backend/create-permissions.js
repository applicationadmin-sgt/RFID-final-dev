const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createUserPermissions() {
  try {
    console.log('Creating user permissions for student entry...');
    
    const user = await prisma.userLogin.findFirst({
      where: { uid: '12345' }
    });
    
    if (!user) {
      console.log('❌ User not found');
      return;
    }
    
    console.log('User found:', user.email);
    
    // Create department permission for ADMISSION department
    await prisma.userDepartmentPermission.create({
      data: {
        userId: user.id,
        department: 'ADMISSION', // This is the enum value
        permissions: ['student_data_entry_edit', 'student_data_entry_approve']
      }
    });
    
    console.log('✅ ADMISSION department permissions created');
    
    // Also create for other departments to make user more versatile
    await prisma.userDepartmentPermission.create({
      data: {
        userId: user.id,
        department: 'REGISTRAR',
        permissions: ['student_data_entry_edit', 'student_data_entry_approve']
      }
    });
    
    console.log('✅ REGISTRAR department permissions created');
    
    // Verify permissions were created
    const updatedUser = await prisma.userLogin.findFirst({
      where: { uid: '12345' },
      include: {
        departmentPermissions: true
      }
    });
    
    console.log('Total permissions:', updatedUser.departmentPermissions.length);
    updatedUser.departmentPermissions.forEach((perm, index) => {
      console.log(`${index + 1}. Department: ${perm.department}, Permissions: ${JSON.stringify(perm.permissions)}`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

createUserPermissions();