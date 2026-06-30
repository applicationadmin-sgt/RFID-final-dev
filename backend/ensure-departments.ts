import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function ensureFixedDepartments() {
  console.log('🔄 Ensuring fixed departments exist...');

  const fixedDepartments = [
    { name: 'Admission', type: 'admission' as any, description: 'Admission department' },
    { name: 'Registrar', type: 'registrar' as any, description: 'Registrar department' },
    { name: 'HR Teaching', type: 'hr_teaching' as any, description: 'HR Teaching department' },
    { name: 'HR Non Teaching', type: 'hr_non_teaching' as any, description: 'HR Non Teaching department' }
  ];

  try {
    for (const dept of fixedDepartments) {
      const existing = await prisma.department.findFirst({
        where: { type: dept.type }
      });

      if (!existing) {
        const created = await prisma.department.create({
          data: dept
        });
        console.log(`✅ Created department: ${created.name}`);
      } else {
        console.log(`ℹ️  Department already exists: ${existing.name}`);
      }
    }

    console.log('✅ All fixed departments are ready!');
  } catch (error) {
    console.error('❌ Error ensuring departments:', error);
  } finally {
    await prisma.$disconnect();
  }
}

ensureFixedDepartments();