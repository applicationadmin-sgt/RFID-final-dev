const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function testLogin() {
  try {
    console.log('Testing login functionality...');
    
    // Find superadmin user
    const user = await prisma.userLogin.findFirst({
      where: {
        OR: [
          { email: '12345' },
          { uid: '12345' },
        ],
      },
    });
    
    console.log('Found user:', user ? {
      uid: user.uid,
      email: user.email,
      role: user.role,
      status: user.status,
      hasPasswordHash: !!user.passwordHash
    } : 'No user found');
    
    if (user) {
      // Test password comparison
      const testPasswords = ['12345', 'admin123', '12345123'];
      for (const testPassword of testPasswords) {
        const isValid = await bcrypt.compare(testPassword, user.passwordHash);
        console.log(`Password "${testPassword}" matches:`, isValid);
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testLogin();