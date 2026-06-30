const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugSuperadminStaff() {
  try {
    console.log('\n=== Checking HR Non-Teaching Staff Created by Super Admin ===\n');
    
    const staff = await prisma.hrNonTeachingStaffDetails.findMany({
      where: {
        metadata: {
          path: ['autoApprovedBySuperadmin'],
          equals: true
        }
      },
      include: {
        employee: {
          include: {
            userLogin: true
          }
        }
      }
    });

    console.log(`Found ${staff.length} staff auto-approved by super admin\n`);

    staff.forEach((s, index) => {
      console.log(`--- Staff ${index + 1} ---`);
      console.log(`Employee ID: ${s.employee.empId}`);
      console.log(`Name: ${s.employee.firstName} ${s.employee.lastName || ''}`);
      console.log(`Email: ${s.employee.userLogin.email}`);
      console.log('\nMetadata:');
      console.log(JSON.stringify(s.metadata, null, 2));
      console.log('\n');
    });

    // Also check all approved staff
    console.log('\n=== All Approved HR Non-Teaching Staff ===\n');
    
    const allApproved = await prisma.hrNonTeachingStaffDetails.findMany({
      where: {
        metadata: {
          path: ['dataEntryStatus'],
          equals: 'approved'
        }
      },
      include: {
        employee: {
          select: {
            empId: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    console.log(`Total approved staff: ${allApproved.length}\n`);
    
    allApproved.forEach((s, index) => {
      const metadata = s.metadata;
      console.log(`${index + 1}. ${s.employee.empId} - ${s.employee.firstName} ${s.employee.lastName || ''}`);
      console.log(`   photoCaptureAllowed: ${metadata.photoCaptureAllowed}`);
      console.log(`   hasPhoto: ${!!metadata.photoPath}`);
      console.log(`   autoApproved: ${metadata.autoApprovedBySuperadmin || false}`);
      console.log('');
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugSuperadminStaff();
