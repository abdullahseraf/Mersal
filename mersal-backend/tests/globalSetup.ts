import { Pool } from 'pg';

export async function setup() {
  const url =
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@localhost:5432/mersal_test?schema=public';
  const pool = new Pool({ connectionString: url });
  try {
    await pool.query(
      'TRUNCATE TABLE pricing_configs, favorites, otp_codes, complaints, notifications, orders, addresses, courier_profiles, users CASCADE'
    );
  } finally {
    await pool.end();
  }
}
