/**
 * Migration Script: Add missing role entries for existing HR Teaching and HR Non-Teaching staff
 * 
 * This script ensures all employees who have HrTeachingStaffDetails or HrNonTeachingStaffDetails
 * also have corresponding role entries in HrTeachingStaffRoles or HrNonTeachingStaffRoles.
 * 
 * This is necessary for department-based filtering to work correctly.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function addMissingRoles() {
  try {
    console.log('Starting migration to add missing role entries...\n');

    // Find all HR Teaching staff who don't have role entries
    const teachingStaff = await prisma.hrTeachingStaffDetails.findMany({
      include: {
        employee: {
          include: {
            hrTeachingStaffRoles: true
          }
        }
      }
    });

    console.log(`Found ${teachingStaff.length} total HR Teaching staff entries`);
    
    const teachingStaffMissingRoles = teachingStaff.filter(
      staff => staff.employee.hrTeachingStaffRoles.length === 0
    );

    console.log(`Found ${teachingStaffMissingRoles.length} HR Teaching staff without role entries`);

    // Create missing teaching staff role entries
    for (const staff of teachingStaffMissingRoles) {
      await prisma.hrTeachingStaffRoles.create({
        data: {
          employeeId: staff.employeeId,
          title: 'Faculty',
          canViewAll: false,
          canModifyAll: false
        }
      });
      console.log(`✅ Created HrTeachingStaffRole for employee ${staff.employee.empId}`);
    }

    // Find all HR Non-Teaching staff who don't have role entries
    const nonTeachingStaff = await prisma.hrNonTeachingStaffDetails.findMany({
      include: {
        employee: {
          include: {
            hrNonTeachingStaffRoles: true
          }
        }
      }
    });

    console.log(`\nFound ${nonTeachingStaff.length} total HR Non-Teaching staff entries`);
    
    const nonTeachingStaffMissingRoles = nonTeachingStaff.filter(
      staff => staff.employee.hrNonTeachingStaffRoles.length === 0
    );

    console.log(`Found ${nonTeachingStaffMissingRoles.length} HR Non-Teaching staff without role entries`);

    // Create missing non-teaching staff role entries
    for (const staff of nonTeachingStaffMissingRoles) {
      await prisma.hrNonTeachingStaffRoles.create({
        data: {
          employeeId: staff.employeeId,
          title: 'Staff',
          canViewAll: false,
          canModifyAll: false
        }
      });
      console.log(`✅ Created HrNonTeachingStaffRole for employee ${staff.employee.empId}`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('Migration Summary:');
    console.log(`  - HR Teaching roles created: ${teachingStaffMissingRoles.length}`);
    console.log(`  - HR Non-Teaching roles created: ${nonTeachingStaffMissingRoles.length}`);
    console.log(`  - Total roles created: ${teachingStaffMissingRoles.length + nonTeachingStaffMissingRoles.length}`);
    console.log('='.repeat(60));
    console.log('\n✅ Migration completed successfully!\n');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

addMissingRoles()
  .then(() => {
    console.log('Script finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });
