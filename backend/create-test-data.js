#!/usr/bin/env node
const { execSync } = require('child_process');
const path = require('path');

console.log('🎯 Creating test data for RFID Management System...');

try {
  // Run the SQL script
  const sqlFile = path.join(__dirname, 'create-test-data.sql');
  const command = `psql -h localhost -U postgres -d sgt_rfid_production -f "${sqlFile}"`;
  
  console.log('📊 Executing SQL script...');
  const output = execSync(command, { encoding: 'utf8' });
  console.log(output);
  
  console.log('✅ Test data created successfully!');
  console.log('🏫 You now have:');
  console.log('   - 4 Faculties (Engineering, Medicine, Business, Sciences)');
  console.log('   - 8 Departments across all faculties');
  console.log('   - 10 Programs with different degree types');
  console.log('   - 6 Active sections for current academic year');
  console.log('');
  console.log('🚀 You can now test the student entry system!');
  
} catch (error) {
  console.error('❌ Error creating test data:', error.message);
  console.log('');
  console.log('💡 Alternative: Run the SQL script manually:');
  console.log(`   psql -h localhost -U postgres -d sgt_rfid_production -f create-test-data.sql`);
}