const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkHierarchy() {
  try {
    console.log('Checking hierarchy data...');
    
    // Check faculties
    const faculties = await prisma.faculty.findMany({
      include: {
        departments: {
          include: {
            programs: true
          }
        }
      }
    });
    
    console.log('Faculties found:', faculties.length);
    faculties.forEach((faculty, index) => {
      console.log(`${index + 1}. Faculty: ${faculty.facultyName} (${faculty.facultyCode}) - Active: ${faculty.isActive}`);
      console.log(`   Departments: ${faculty.departments.length}`);
      faculty.departments.forEach((dept, dIndex) => {
        console.log(`   ${dIndex + 1}. ${dept.departmentName} (${dept.departmentCode}) - Active: ${dept.isActive}`);
        console.log(`      Programs: ${dept.programs.length}`);
        dept.programs.forEach((prog, pIndex) => {
          console.log(`      ${pIndex + 1}. ${prog.programName} (${prog.programCode}) - Active: ${prog.isActive}`);
        });
      });
    });
    
    if (faculties.length === 0) {
      console.log('❌ No faculties found. Need to create hierarchy data.');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkHierarchy();