const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function updateSuperadminPassword() {
  try {
    console.log('Updating superadmin password...');
    
    // Hash the password
    const password = '12345';
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Update the user
    const updatedUser = await prisma.userLogin.update({
      where: { uid: '12345' },
      data: { passwordHash: hashedPassword }
    });
    
    console.log('✅ Password updated for user:', updatedUser.uid);
    
    // Test the password
    const isValid = await bcrypt.compare(password, hashedPassword);
    console.log('✅ Password verification test:', isValid);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateSuperadminPassword();