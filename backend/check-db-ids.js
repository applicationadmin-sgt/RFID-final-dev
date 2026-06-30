const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkData() {
  console.log('📊 Checking database for Faculty/Department/Program...\n');
  
  const faculties = await prisma.faculty.findMany({ take: 3 });
  console.log('Faculties:', faculties.map(f => ({ id: f.id, name: f.facultyName })));
  
  const departments = await prisma.department.findMany({ take: 3 });
  console.log('Departments:', departments.map(d => ({ id: d.id, name: d.departmentName, facultyId: d.facultyId })));
  
  const programs = await prisma.program.findMany({ take: 3 });
  console.log('Programs:', programs.map(p => ({ id: p.id, name: p.programName, departmentId: p.departmentId })));
  
  await prisma.$disconnect();
}

checkData().catch(console.error);
