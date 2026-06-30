const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function testSuperadminUser() {
  try {
    console.log('🔍 Checking superadmin user in database...');
    
    // Find superadmin by UID
    const user = await prisma.userLogin.findFirst({
      where: {
        OR: [
          { uid: '12345' },
          { email: '12345' }
        ]
      },
      include: {
        employeeDetails: true
      }
    });

    if (!user) {
      console.log('❌ Superadmin user not found in database');
      console.log('ℹ️  Creating superadmin user...');
      
      const hashedPassword = await bcrypt.hash('12345', 10);
      
      const newUser = await prisma.userLogin.create({
        data: {
          uid: '12345',
          email: 'superadmin@example.com',
          passwordHash: hashedPassword,
          role: 'superadmin',
          status: 'active'
        }
      });
      
      console.log('✅ Superadmin user created:', newUser.id);
    } else {
      console.log('✅ Superadmin user found:', user.id);
      console.log('   UID:', user.uid);
      console.log('   Email:', user.email);
      console.log('   Role:', user.role);
      console.log('   Status:', user.status);
      
      // Test password
      const isPasswordValid = await bcrypt.compare('12345', user.passwordHash);
      console.log('   Password valid:', isPasswordValid);
      
      if (!isPasswordValid) {
        console.log('🔧 Updating password...');
        const hashedPassword = await bcrypt.hash('12345', 10);
        await prisma.userLogin.update({
          where: { id: user.id },
          data: { passwordHash: hashedPassword }
        });
        console.log('✅ Password updated');
      }
      
      if (user.status !== 'active') {
        console.log('🔧 Updating status to active...');
        await prisma.userLogin.update({
          where: { id: user.id },
          data: { status: 'active' }
        });
        console.log('✅ Status updated to active');
      }
    }
    
    console.log('✅ Superadmin user is ready');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testSuperadminUser();