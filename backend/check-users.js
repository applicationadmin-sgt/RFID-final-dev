const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUsers() {
  try {
    console.log('Checking existing users in database...');
    
    const users = await prisma.userLogin.findMany({
      select: {
        id: true,
        uid: true,
        email: true,
        role: true,
        status: true,
        passwordHash: true // to see if password exists
      },
      take: 5
    });
    
    console.log('Found users:', users.length);
    users.forEach((user, index) => {
      console.log(`${index + 1}. UID: ${user.uid}, Email: ${user.email}, Role: ${user.role}, Status: ${user.status}, HasPassword: ${!!user.passwordHash}`);
    });
    
    if (users.length === 0) {
      console.log('❌ No users found in database. Run seed script first.');
    }
    
  } catch (error) {
    console.error('Error checking users:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();