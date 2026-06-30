const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedHierarchyData() {
  try {
    console.log('🌱 Seeding hierarchy data...');

    // Create faculties
    const faculties = [
      {
        facultyCode: 'SOE',
        facultyName: 'School of Engineering',
        facultyType: 'engineering',
        shortName: 'Engineering',
        description: 'The School of Engineering offers comprehensive engineering programs',
        establishedYear: 2010,
        contactEmail: 'engineering@sgtuniversity.org',
        contactPhone: '+91-9876543210',
        officeLocation: 'Block A, 1st Floor',
        websiteUrl: 'https://sgtuniversity.org/engineering',
      },
      {
        facultyCode: 'SOM',
        facultyName: 'School of Management',
        facultyType: 'management',
        shortName: 'Management',
        description: 'The School of Management provides business and management education',
        establishedYear: 2012,
        contactEmail: 'management@sgtuniversity.org',
        contactPhone: '+91-9876543211',
        officeLocation: 'Block B, 2nd Floor',
        websiteUrl: 'https://sgtuniversity.org/management',
      },
      {
        facultyCode: 'SOS',
        facultyName: 'School of Science',
        facultyType: 'science',
        shortName: 'Science',
        description: 'The School of Science offers pure and applied science programs',
        establishedYear: 2015,
        contactEmail: 'science@sgtuniversity.org',
        contactPhone: '+91-9876543212',
        officeLocation: 'Block C, 3rd Floor',
        websiteUrl: 'https://sgtuniversity.org/science',
      }
    ];

    const createdFaculties = [];
    for (const faculty of faculties) {
      const existingFaculty = await prisma.facultySchoolList.findUnique({
        where: { facultyCode: faculty.facultyCode }
      });

      if (!existingFaculty) {
        const created = await prisma.facultySchoolList.create({ data: faculty });
        createdFaculties.push(created);
        console.log(`✅ Created faculty: ${faculty.facultyName}`);
      } else {
        createdFaculties.push(existingFaculty);
        console.log(`ℹ️  Faculty already exists: ${faculty.facultyName}`);
      }
    }

    // Create departments
    const departments = [
      // Engineering Departments
      {
        facultyId: createdFaculties[0].id, // School of Engineering
        departmentCode: 'CSE',
        departmentName: 'Computer Science & Engineering',
        shortName: 'CSE',
        description: 'Department of Computer Science and Engineering',
        establishedYear: 2010,
        contactEmail: 'cse@sgtuniversity.org',
        contactPhone: '+91-9876543220',
        officeLocation: 'Block A, Room 101',
      },
      {
        facultyId: createdFaculties[0].id, // School of Engineering
        departmentCode: 'ME',
        departmentName: 'Mechanical Engineering',
        shortName: 'Mechanical',
        description: 'Department of Mechanical Engineering',
        establishedYear: 2011,
        contactEmail: 'me@sgtuniversity.org',
        contactPhone: '+91-9876543221',
        officeLocation: 'Block A, Room 201',
      },
      {
        facultyId: createdFaculties[0].id, // School of Engineering
        departmentCode: 'EE',
        departmentName: 'Electrical Engineering',
        shortName: 'Electrical',
        description: 'Department of Electrical Engineering',
        establishedYear: 2012,
        contactEmail: 'ee@sgtuniversity.org',
        contactPhone: '+91-9876543222',
        officeLocation: 'Block A, Room 301',
      },
      // Management Departments
      {
        facultyId: createdFaculties[1].id, // School of Management
        departmentCode: 'MBA',
        departmentName: 'Master of Business Administration',
        shortName: 'MBA',
        description: 'Department of Business Administration',
        establishedYear: 2012,
        contactEmail: 'mba@sgtuniversity.org',
        contactPhone: '+91-9876543230',
        officeLocation: 'Block B, Room 101',
      },
      {
        facultyId: createdFaculties[1].id, // School of Management
        departmentCode: 'BBA',
        departmentName: 'Bachelor of Business Administration',
        shortName: 'BBA',
        description: 'Department of Business Administration - Undergraduate',
        establishedYear: 2013,
        contactEmail: 'bba@sgtuniversity.org',
        contactPhone: '+91-9876543231',
        officeLocation: 'Block B, Room 201',
      },
      // Science Departments
      {
        facultyId: createdFaculties[2].id, // School of Science
        departmentCode: 'PHYS',
        departmentName: 'Physics',
        shortName: 'Physics',
        description: 'Department of Physics',
        establishedYear: 2015,
        contactEmail: 'physics@sgtuniversity.org',
        contactPhone: '+91-9876543240',
        officeLocation: 'Block C, Room 101',
      },
      {
        facultyId: createdFaculties[2].id, // School of Science
        departmentCode: 'CHEM',
        departmentName: 'Chemistry',
        shortName: 'Chemistry',
        description: 'Department of Chemistry',
        establishedYear: 2015,
        contactEmail: 'chemistry@sgtuniversity.org',
        contactPhone: '+91-9876543241',
        officeLocation: 'Block C, Room 201',
      }
    ];

    const createdDepartments = [];
    for (const department of departments) {
      const existingDepartment = await prisma.department.findUnique({
        where: { departmentCode: department.departmentCode }
      });

      if (!existingDepartment) {
        const created = await prisma.department.create({ data: department });
        createdDepartments.push(created);
        console.log(`✅ Created department: ${department.departmentName}`);
      } else {
        createdDepartments.push(existingDepartment);
        console.log(`ℹ️  Department already exists: ${department.departmentName}`);
      }
    }

    // Create programs
    const programs = [
      // CSE Programs
      {
        departmentId: createdDepartments[0].id, // CSE
        programCode: 'BTECH-CSE',
        programName: 'Bachelor of Technology in Computer Science & Engineering',
        programType: 'undergraduate',
        shortName: 'B.Tech CSE',
        description: 'Four-year undergraduate program in Computer Science and Engineering',
        durationYears: 4,
        durationSemesters: 8,
        totalCredits: 160,
        admissionCapacity: 120,
        accreditationBody: 'AICTE',
        accreditationStatus: 'Approved',
      },
      {
        departmentId: createdDepartments[0].id, // CSE
        programCode: 'MTECH-CSE',
        programName: 'Master of Technology in Computer Science & Engineering',
        programType: 'postgraduate',
        shortName: 'M.Tech CSE',
        description: 'Two-year postgraduate program in Computer Science and Engineering',
        durationYears: 2,
        durationSemesters: 4,
        totalCredits: 80,
        admissionCapacity: 30,
        accreditationBody: 'AICTE',
        accreditationStatus: 'Approved',
      },
      // Mechanical Engineering Programs
      {
        departmentId: createdDepartments[1].id, // ME
        programCode: 'BTECH-ME',
        programName: 'Bachelor of Technology in Mechanical Engineering',
        programType: 'undergraduate',
        shortName: 'B.Tech ME',
        description: 'Four-year undergraduate program in Mechanical Engineering',
        durationYears: 4,
        durationSemesters: 8,
        totalCredits: 160,
        admissionCapacity: 100,
        accreditationBody: 'AICTE',
        accreditationStatus: 'Approved',
      },
      // Electrical Engineering Programs
      {
        departmentId: createdDepartments[2].id, // EE
        programCode: 'BTECH-EE',
        programName: 'Bachelor of Technology in Electrical Engineering',
        programType: 'undergraduate',
        shortName: 'B.Tech EE',
        description: 'Four-year undergraduate program in Electrical Engineering',
        durationYears: 4,
        durationSemesters: 8,
        totalCredits: 160,
        admissionCapacity: 80,
        accreditationBody: 'AICTE',
        accreditationStatus: 'Approved',
      },
      // MBA Programs
      {
        departmentId: createdDepartments[3].id, // MBA
        programCode: 'MBA-GEN',
        programName: 'Master of Business Administration - General',
        programType: 'postgraduate',
        shortName: 'MBA General',
        description: 'Two-year MBA program with general management focus',
        durationYears: 2,
        durationSemesters: 4,
        totalCredits: 80,
        admissionCapacity: 60,
        accreditationBody: 'UGC',
        accreditationStatus: 'Recognized',
      },
      {
        departmentId: createdDepartments[3].id, // MBA
        programCode: 'MBA-HR',
        programName: 'Master of Business Administration - Human Resources',
        programType: 'postgraduate',
        shortName: 'MBA HR',
        description: 'Two-year MBA program specializing in Human Resources',
        durationYears: 2,
        durationSemesters: 4,
        totalCredits: 80,
        admissionCapacity: 40,
        accreditationBody: 'UGC',
        accreditationStatus: 'Recognized',
      },
      // BBA Programs
      {
        departmentId: createdDepartments[4].id, // BBA
        programCode: 'BBA-GEN',
        programName: 'Bachelor of Business Administration',
        programType: 'undergraduate',
        shortName: 'BBA',
        description: 'Three-year undergraduate program in Business Administration',
        durationYears: 3,
        durationSemesters: 6,
        totalCredits: 120,
        admissionCapacity: 80,
        accreditationBody: 'UGC',
        accreditationStatus: 'Recognized',
      },
      // Physics Programs
      {
        departmentId: createdDepartments[5].id, // Physics
        programCode: 'BSC-PHYS',
        programName: 'Bachelor of Science in Physics',
        programType: 'undergraduate',
        shortName: 'B.Sc Physics',
        description: 'Three-year undergraduate program in Physics',
        durationYears: 3,
        durationSemesters: 6,
        totalCredits: 120,
        admissionCapacity: 50,
        accreditationBody: 'UGC',
        accreditationStatus: 'Recognized',
      },
      {
        departmentId: createdDepartments[5].id, // Physics
        programCode: 'MSC-PHYS',
        programName: 'Master of Science in Physics',
        programType: 'postgraduate',
        shortName: 'M.Sc Physics',
        description: 'Two-year postgraduate program in Physics',
        durationYears: 2,
        durationSemesters: 4,
        totalCredits: 80,
        admissionCapacity: 25,
        accreditationBody: 'UGC',
        accreditationStatus: 'Recognized',
      },
      // Chemistry Programs
      {
        departmentId: createdDepartments[6].id, // Chemistry
        programCode: 'BSC-CHEM',
        programName: 'Bachelor of Science in Chemistry',
        programType: 'undergraduate',
        shortName: 'B.Sc Chemistry',
        description: 'Three-year undergraduate program in Chemistry',
        durationYears: 3,
        durationSemesters: 6,
        totalCredits: 120,
        admissionCapacity: 40,
        accreditationBody: 'UGC',
        accreditationStatus: 'Recognized',
      }
    ];

    for (const program of programs) {
      const existingProgram = await prisma.program.findUnique({
        where: { programCode: program.programCode }
      });

      if (!existingProgram) {
        await prisma.program.create({ data: program });
        console.log(`✅ Created program: ${program.programName}`);
      } else {
        console.log(`ℹ️  Program already exists: ${program.programName}`);
      }
    }

    console.log('🎉 Hierarchy data seeding completed successfully!');
    
    // Print summary
    const stats = await prisma.$transaction([
      prisma.facultySchoolList.count(),
      prisma.department.count(),
      prisma.program.count(),
    ]);

    console.log('\n📊 Current Hierarchy Statistics:');
    console.log(`   Faculties: ${stats[0]}`);
    console.log(`   Departments: ${stats[1]}`);
    console.log(`   Programs: ${stats[2]}`);

  } catch (error) {
    console.error('❌ Error seeding hierarchy data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedHierarchyData();