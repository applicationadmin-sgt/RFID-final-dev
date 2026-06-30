import { PrismaClient, UserRole, UserStatus, DepartmentType, CardHolderType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create departments
  const admissionDept = await prisma.department.create({
    data: {
      type: DepartmentType.ADMISSION,
      name: 'Admission Department',
      description: 'Handles student admissions and initial card issuance',
    },
  });

  const registrarDept = await prisma.department.create({
    data: {
      type: DepartmentType.REGISTRAR,
      name: 'Registrar Department',
      description: 'Academic administration and student record management',
    },
  });

  const hrFacultyDept = await prisma.department.create({
    data: {
      type: DepartmentType.HR_FACULTY,
      name: 'HR - Faculty',
      description: 'Human Resources department for faculty management',
    },
  });

  const hrStaffDept = await prisma.department.create({
    data: {
      type: DepartmentType.HR_STAFF,
      name: 'HR - Staff',
      description: 'Human Resources department for staff management',
    },
  });

  // Create SuperAdmin
  const hashedPassword = await bcrypt.hash('SuperAdmin@123', 12);
  const superAdmin = await prisma.user.create({
    data: {
      uid: '000000',
      email: 'superadmin@sgtuniversity.org',
      password: hashedPassword,
      name: 'Super Administrator',
      phone: '+91-9999999999',
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      permissions: {
        canCreateUsers: true,
        canViewAllAnalytics: true,
        canManageSystemConfig: true,
        canAccessAllDepartments: true,
      },
    },
  });

  // Create Admin
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.create({
    data: {
      uid: '000001',
      email: 'admin@sgtuniversity.org',
      password: adminPassword,
      name: 'System Administrator',
      phone: '+91-9999999998',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      permissions: {
        canCreateHeads: true,
        canCreateExecutives: true,
        canViewGlobalAnalytics: true,
        canManagePermissions: true,
        canAccessAuditLogs: true,
      },
    },
  });

  // Create Department Heads
  const admissionHeadPassword = await bcrypt.hash('Head@123', 12);
  const admissionHead = await prisma.user.create({
    data: {
      uid: '000002',
      email: 'admission.head@sgtuniversity.org',
      password: admissionHeadPassword,
      name: 'Admission Department Head',
      phone: '+91-9999999997',
      role: UserRole.HEAD,
      status: UserStatus.ACTIVE,
      departmentId: admissionDept.id,
      permissions: {
        canCreateCardHolders: true,
        canApproveEntries: true,
        canApproveReissues: true,
        canManageExecutives: true,
        canViewDepartmentAnalytics: true,
      },
    },
  });

  const registrarHeadPassword = await bcrypt.hash('Head@123', 12);
  const registrarHead = await prisma.user.create({
    data: {
      uid: '000003',
      email: 'registrar.head@sgtuniversity.org',
      password: registrarHeadPassword,
      name: 'Registrar Department Head',
      phone: '+91-9999999996',
      role: UserRole.HEAD,
      status: UserStatus.ACTIVE,
      departmentId: registrarDept.id,
      permissions: {
        canCreateCardHolders: true,
        canApproveEntries: true,
        canApproveReissues: true,
        canManageExecutives: true,
        canViewDepartmentAnalytics: true,
      },
    },
  });

  const hrFacultyHeadPassword = await bcrypt.hash('Head@123', 12);
  const hrFacultyHead = await prisma.user.create({
    data: {
      uid: '000004',
      email: 'hr.faculty.head@sgtuniversity.org',
      password: hrFacultyHeadPassword,
      name: 'HR Faculty Department Head',
      phone: '+91-9999999995',
      role: UserRole.HEAD,
      status: UserStatus.ACTIVE,
      departmentId: hrFacultyDept.id,
      permissions: {
        canCreateCardHolders: true,
        canApproveEntries: true,
        canApproveReissues: true,
        canManageExecutives: true,
        canViewDepartmentAnalytics: true,
      },
    },
  });

  const hrStaffHeadPassword = await bcrypt.hash('Head@123', 12);
  const hrStaffHead = await prisma.user.create({
    data: {
      uid: '000005',
      email: 'hr.staff.head@sgtuniversity.org',
      password: hrStaffHeadPassword,
      name: 'HR Staff Department Head',
      phone: '+91-9999999994',
      role: UserRole.HEAD,
      status: UserStatus.ACTIVE,
      departmentId: hrStaffDept.id,
      permissions: {
        canCreateCardHolders: true,
        canApproveEntries: true,
        canApproveReissues: true,
        canManageExecutives: true,
        canViewDepartmentAnalytics: true,
      },
    },
  });

  // Create Executives
  const executivePassword = await bcrypt.hash('Executive@123', 12);
  
  const admissionExecutive = await prisma.user.create({
    data: {
      uid: '000006',
      email: 'admission.exec@sgtuniversity.org',
      password: executivePassword,
      name: 'Admission Executive',
      phone: '+91-9999999993',
      role: UserRole.EXECUTIVE,
      status: UserStatus.ACTIVE,
      departmentId: admissionDept.id,
      permissions: {
        canDataEntry: true,
        canCapturePhotos: true,
        canPrintCards: true,
        canViewDepartmentRecords: true,
      },
    },
  });

  const registrarExecutive = await prisma.user.create({
    data: {
      uid: '000007',
      email: 'registrar.exec@sgtuniversity.org',
      password: executivePassword,
      name: 'Registrar Executive',
      phone: '+91-9999999992',
      role: UserRole.EXECUTIVE,
      status: UserStatus.ACTIVE,
      departmentId: registrarDept.id,
      permissions: {
        canDataEntry: true,
        canCapturePhotos: true,
        canPrintCards: true,
        canViewDepartmentRecords: true,
      },
    },
  });

  // Create sample students as card holders
  const studentPassword = await bcrypt.hash('Student@123', 12);
  
  const student1User = await prisma.user.create({
    data: {
      uid: '000008',
      email: 'student1@sgtuniversity.org',
      password: studentPassword,
      name: 'John Doe',
      phone: '+91-9999999991',
      role: UserRole.CARD_HOLDER,
      status: UserStatus.ACTIVE,
    },
  });

  const student1CardHolder = await prisma.cardHolder.create({
    data: {
      userId: student1User.id,
      regNo: 'SGT2024001',
      name: 'John Doe',
      email: 'student1@sgtuniversity.org',
      phone: '+91-9999999991',
      type: CardHolderType.STUDENT,
      departmentId: admissionDept.id,
      course: 'Computer Science Engineering',
      batch: '2024-2028',
      validFrom: new Date(),
      validTo: new Date(new Date().setFullYear(new Date().getFullYear() + 4)),
      createdById: admissionExecutive.id,
    },
  });

  // Initialize UID counter
  await prisma.uidCounter.create({
    data: {
      currentValue: 8,
      prefix: '',
    },
  });

  // Initialize system configuration
  await prisma.systemConfig.createMany({
    data: [
      {
        key: 'UID_START_VALUE',
        value: '000000',
        type: 'string',
        description: 'Starting value for UID generation',
      },
      {
        key: 'CARD_VALIDITY_YEARS',
        value: '4',
        type: 'number',
        description: 'Default validity period for cards in years',
      },
      {
        key: 'REISSUE_FEE_BROKEN',
        value: '100',
        type: 'number',
        description: 'Fee for broken card reissue',
      },
      {
        key: 'REISSUE_FEE_LOST',
        value: '150',
        type: 'number',
        description: 'Fee for lost card reissue',
      },
      {
        key: 'REISSUE_FEE_INFO_UPDATE',
        value: '50',
        type: 'number',
        description: 'Fee for information update reissue',
      },
      {
        key: 'UNIVERSITY_NAME',
        value: 'SGT University',
        type: 'string',
        description: 'University name for card templates',
        isPublic: true,
      },
      {
        key: 'UNIVERSITY_LOGO_URL',
        value: '/images/sgt-logo.png',
        type: 'string',
        description: 'University logo URL for cards',
        isPublic: true,
      },
    ],
  });

  console.log('✅ Database seed completed successfully!');
  console.log('\n📋 Created Users:');
  console.log('SuperAdmin: superadmin@sgtuniversity.org / SuperAdmin@123');
  console.log('Admin: admin@sgtuniversity.org / Admin@123');
  console.log('Admission Head: admission.head@sgtuniversity.org / Head@123');
  console.log('Registrar Head: registrar.head@sgtuniversity.org / Head@123');
  console.log('HR Faculty Head: hr.faculty.head@sgtuniversity.org / Head@123');
  console.log('HR Staff Head: hr.staff.head@sgtuniversity.org / Head@123');
  console.log('Admission Executive: admission.exec@sgtuniversity.org / Executive@123');
  console.log('Registrar Executive: registrar.exec@sgtuniversity.org / Executive@123');
  console.log('Student: student1@sgtuniversity.org / Student@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });