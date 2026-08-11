const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();
console.log('DATABASE_URL=' + process.env.DATABASE_URL);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.connect()
  .then(client => client.query('SELECT 1')
    .then(res => {
      console.log('SUCCESS', res.rows);
      client.release();
      return pool.end();
    }))
  .catch(err => {
    console.error('ERROR', err);
    pool.end().then(() => process.exit(1));
  });
