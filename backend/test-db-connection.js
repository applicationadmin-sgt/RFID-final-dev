const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('Testing database connection...');
    
    // Test basic connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');
    
    // Test table access
    const userCount = await prisma.userLogin.count();
    console.log(`✅ UserLogin table accessible. Current users: ${userCount}`);
    
    const employeeCount = await prisma.employeeDetails.count();
    console.log(`✅ EmployeeDetails table accessible. Current employees: ${employeeCount}`);
    
    // Test if we can read all users
    const users = await prisma.userLogin.findMany({
      select: {
        id: true,
        uid: true,
        email: true,
        role: true,
        status: true
      }
    });
    console.log('✅ Existing users:', users);
    
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    console.error('Error details:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();