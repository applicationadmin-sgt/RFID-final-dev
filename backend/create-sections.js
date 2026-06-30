const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createSections() {
  try {
    console.log('Creating sections for programs...');
    
    const programs = await prisma.program.findMany({
      include: {
        sections: true
      }
    });
    
    for (const program of programs) {
      if (program.sections.length === 0) {
        console.log(`Creating sections for program: ${program.programName}`);
        
        // Create default sections A and B for each program
        const currentYear = new Date().getFullYear();
        
        await prisma.section.create({
          data: {
            sectionName: 'Section A',
            sectionCode: 'A',
            programId: program.id,
            academicYear: `${currentYear}-${currentYear + 1}`,
            semester: 1,
            batchYear: currentYear,
            capacity: 60,
          }
        });
        
        await prisma.section.create({
          data: {
            sectionName: 'Section B',
            sectionCode: 'B',
            programId: program.id,
            academicYear: `${currentYear}-${currentYear + 1}`,
            semester: 1,
            batchYear: currentYear,
            capacity: 60,
          }
        });
        
        console.log(`✅ Created sections A and B for ${program.programName}`);
      } else {
        console.log(`✅ Program ${program.programName} already has ${program.sections.length} sections`);
      }
    }
    
    console.log('🎉 Sections creation completed!');
    
  } catch (error) {
    console.error('Error creating sections:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

createSections();