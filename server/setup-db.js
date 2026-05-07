const fs = require('fs');
const pool = require('./db/db');
const bcrypt = require('bcrypt');

async function setup() {
  try {
    // Run migrations
    console.log('Running migrations...');
    const migrations = fs.readFileSync('./db/migrations.sql', 'utf8');
    await pool.query(migrations);
    console.log('✓ Migrations complete');

    // Run seed (but skip users — we'll handle those separately with fresh hashes)
    console.log('Running seed data...');
    const seed = fs.readFileSync('./db/seed.sql', 'utf8');
    await pool.query(seed);
    console.log('✓ Seed data inserted');

    // Now fix the password hashes (the ones in seed.sql may be corrupted by shell escaping)
    console.log('Fixing password hashes...');
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const staffHash = await bcrypt.hash('Staff@123', 10);

    await pool.query("UPDATE users SET password_hash = $1 WHERE email = 'admin@timetablegen.com'", [adminHash]);
    await pool.query("UPDATE users SET password_hash = $1 WHERE email = 'staff@timetablegen.com'", [staffHash]);

    // Verify
    const { rows } = await pool.query("SELECT email, password_hash FROM users");
    for (const row of rows) {
      const pw = row.email.includes('admin') ? 'Admin@123' : 'Staff@123';
      const ok = await bcrypt.compare(pw, row.password_hash);
      console.log(`  ${row.email}: ${ok ? '✓ password OK' : '✗ MISMATCH'}`);
    }

    console.log('\n✓ Database setup complete! You can now login.');
    process.exit(0);
  } catch (err) {
    console.error('Setup error:', err.message);
    process.exit(1);
  }
}

setup();
