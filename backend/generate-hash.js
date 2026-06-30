const bcrypt = require('bcryptjs');

// Generate a proper hash for password '12345'
const password = '12345';
const hash = bcrypt.hashSync(password, 10);

console.log('Password:', password);
console.log('Generated hash:', hash);
console.log('Verification test:', bcrypt.compareSync(password, hash));

// Write SQL update command to file
const fs = require('fs');
const sql = `UPDATE user_login SET password_hash = '${hash}' WHERE uid = '12345';`;
fs.writeFileSync('update-password.sql', sql);
console.log('SQL command written to update-password.sql');