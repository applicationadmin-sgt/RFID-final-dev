import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

declare const process: {
  env: {
    SUPERADMIN_PASSWORD?: string;
    SUPERADMIN_UID?: string;
    SUPERADMIN_EMAIL?: string;
    [key: string]: string | undefined;
  };
};

const prisma = new PrismaClient();

async function main() {
  console.log('Checking for existing superadmin...');

  const existing = await prisma.userLogin.findFirst({ where: { role: 'superadmin' } });
  if (existing) {
    console.log('Superadmin already exists:', existing.uid, existing.email);
    return;
  }

  const password = process.env.SUPERADMIN_PASSWORD || 'SuperAdmin@123';
  const uid = process.env.SUPERADMIN_UID || '12345';
  const email = process.env.SUPERADMIN_EMAIL || 'superadmin@sgtuniversity.org';

  const hashed = await bcrypt.hash(password, 12);

  const created = await prisma.userLogin.create({
    data: {
      uid,
      email,
      passwordHash: hashed,
      role: 'superadmin',
      status: 'active'
    }
  });

  // Create minimal employee details row
  await prisma.employeeDetails.create({
    data: {
      userLoginId: created.id,
      firstName: 'Super',
      lastName: 'Admin',
      displayName: 'Super Admin',
        // No department for administration
    }
  });

  console.log('Created superadmin:');
  console.log(' UID:', uid);
  console.log(' Email:', email);
  console.log(' Password:', password);
  console.log('Note: Change the password after first login. To override defaults, set environment variables SUPERADMIN_UID, SUPERADMIN_EMAIL, and SUPERADMIN_PASSWORD before running this script.');
}

main()
  .catch(e => {
    console.error('Failed to create superadmin:', e);
    // process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
