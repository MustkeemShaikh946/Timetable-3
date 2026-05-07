const bcrypt = require('bcrypt');
const pool = require('./db/db');

async function fixPasswords() {
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const staffHash = await bcrypt.hash('Staff@123', 10);
  
  console.log('Admin hash:', adminHash);
  console.log('Staff hash:', staffHash);
  
  // Verify before updating
  const adminOk = await bcrypt.compare('Admin@123', adminHash);
  const staffOk = await bcrypt.compare('Staff@123', staffHash);
  console.log('Admin verify:', adminOk);
  console.log('Staff verify:', staffOk);
  
  // Update database directly
  await pool.query("UPDATE users SET password_hash = $1 WHERE email = 'admin@timetablegen.com'", [adminHash]);
  await pool.query("UPDATE users SET password_hash = $1 WHERE email = 'staff@timetablegen.com'", [staffHash]);
  
  console.log('Passwords updated in database!');
  process.exit(0);
}

fixPasswords().catch(err => { console.error(err); process.exit(1); });
