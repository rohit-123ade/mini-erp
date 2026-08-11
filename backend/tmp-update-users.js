const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  const users = [
    { email: 'admin@gmail.com', password: 'Admin@123' },
    { email: 'sales@gmail.com', password: 'Sales@123' },
    { email: 'warehouse@gmail.com', password: 'Warehouse@123' },
    { email: 'accounts@gmail.com', password: 'Accounts@123' }
  ];

  for (const user of users) {
    const hash = await bcrypt.hash(user.password, 10);
    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [hash, user.email]);
    console.log(`updated ${user.email}`);
  }

  await pool.end();
  console.log('done');
})();
