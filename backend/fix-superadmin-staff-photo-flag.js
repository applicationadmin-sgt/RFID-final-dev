const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixSuperadminStaff() {
  try {
    console.log('\n=== Fixing Staff Created by Super Admin ===\n');
    
    // Fix HR Non-Teaching Staff
    const nonTeachingStaff = await prisma.hrNonTeachingStaffDetails.findMany({
      where: {
        AND: [
          {
            metadata: {
              path: ['autoApprovedBySuperadmin'],
              equals: true
            }
          },
          {
            metadata: {
              path: ['dataEntryStatus'],
              equals: 'approved'
            }
          }
        ]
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

    console.log(`Found ${nonTeachingStaff.length} non-teaching staff to fix\n`);

    for (const staff of nonTeachingStaff) {
      const metadata = staff.metadata;
      
      // Check if photoCaptureAllowed is missing or false
      if (!metadata.photoCaptureAllowed) {
        const updatedMetadata = {
          ...metadata,
          photoCaptureAllowed: true
        };

        await prisma.hrNonTeachingStaffDetails.update({
          where: { id: staff.id },
          data: { metadata: updatedMetadata }
        });

        console.log(`✅ Fixed: ${staff.employee.empId} - ${staff.employee.firstName} ${staff.employee.lastName || ''}`);
      } else {
        console.log(`✓ Already OK: ${staff.employee.empId} - ${staff.employee.firstName} ${staff.employee.lastName || ''}`);
      }
    }

    // Fix HR Teaching Staff (Faculty)
    console.log('\n--- Checking Teaching Staff ---\n');
    
    const teachingStaff = await prisma.hrTeachingStaffDetails.findMany({
      where: {
        AND: [
          {
            metadata: {
              path: ['autoApprovedBySuperadmin'],
              equals: true
            }
          },
          {
            metadata: {
              path: ['dataEntryStatus'],
              equals: 'approved'
            }
          }
        ]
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

    console.log(`Found ${teachingStaff.length} teaching staff to fix\n`);

    for (const staff of teachingStaff) {
      const metadata = staff.metadata;
      
      // Check if photoCaptureAllowed is missing or false
      if (!metadata.photoCaptureAllowed) {
        const updatedMetadata = {
          ...metadata,
          photoCaptureAllowed: true
        };

        await prisma.hrTeachingStaffDetails.update({
          where: { id: staff.id },
          data: { metadata: updatedMetadata }
        });

        console.log(`✅ Fixed: ${staff.employee.empId} - ${staff.employee.firstName} ${staff.employee.lastName || ''}`);
      } else {
        console.log(`✓ Already OK: ${staff.employee.empId} - ${staff.employee.firstName} ${staff.employee.lastName || ''}`);
      }
    }

    console.log('\n✅ Migration complete!\n');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixSuperadminStaff();
