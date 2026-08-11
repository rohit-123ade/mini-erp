const { Pool } = require('pg');
const dotenv = require('dotenv');
const fs = require('fs');

console.log('cwd', process.cwd());
console.log('env file exists', fs.existsSync('.env'));
console.log('env content', fs.readFileSync('.env', 'utf8'));
dotenv.config();
console.log('DATABASE_URL', process.env.DATABASE_URL);

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });

(async () => {
  try {
    const client = await pool.connect();
    const res = await client.query('SELECT version()');
    console.log('connected ok', res.rows[0]);
    client.release();
  } catch (err) {
    console.error('connect error', err);
  } finally {
    await pool.end();
  }
})();
