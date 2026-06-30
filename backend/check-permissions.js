const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserPermissions() {
  try {
    console.log('Checking user permissions...');
    
    const user = await prisma.userLogin.findFirst({
      where: { uid: '12345' },
      include: {
        departmentPermissions: true
      }
    });
    
    if (user) {
      console.log('User found:', user.email);
      console.log('Role:', user.role);
      console.log('Department permissions:', user.departmentPermissions.length);
      
      user.departmentPermissions.forEach((perm, index) => {
        console.log(`${index + 1}. Department: ${perm.department}, Permissions: ${JSON.stringify(perm.permissions)}`);
      });
      
      if (user.departmentPermissions.length === 0) {
        console.log('❌ No department permissions found. Need to create permissions.');
        
        // Create department permissions for admission department
        const admissionDept = await prisma.department.findFirst({
          where: { type: 'ADMISSION' }
        });
        
        if (admissionDept) {
          console.log('Creating admission department permissions...');
          await prisma.userDepartmentPermission.create({
            data: {
              userId: user.id,
              department: 'ADMISSION',
              permissions: ['student_data_entry_edit', 'student_data_entry_approve']
            }
          });
          console.log('✅ Permissions created');
        } else {
          console.log('❌ Admission department not found');
        }
      }
    } else {
      console.log('❌ User not found');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserPermissions();