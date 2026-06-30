const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function testPasswordVerification() {
  try {
    console.log('Testing password verification...');
    
    // Find the user
    const user = await prisma.userLogin.findFirst({
      where: {
        OR: [
          { uid: '12345' },
          { email: '12345' }
        ]
      }
    });
    
    if (!user) {
      console.log('❌ User not found');
      return;
    }
    
    console.log('✅ User found:');
    console.log('  UID:', user.uid);
    console.log('  Email:', user.email);
    console.log('  Role:', user.role);
    console.log('  Status:', user.status);
    console.log('  Password hash exists:', !!user.passwordHash);
    
    // Test password verification
    const testPassword = '12345';
    const isValid = await bcrypt.compare(testPassword, user.passwordHash);
    console.log(`  Password "${testPassword}" is valid:`, isValid);
    
    // Test other common passwords
    const passwords = ['admin', 'password', 'superadmin', 'SuperAdmin@123'];
    for (const pwd of passwords) {
      const isValidPwd = await bcrypt.compare(pwd, user.passwordHash);
      console.log(`  Password "${pwd}" is valid:`, isValidPwd);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testPasswordVerification();