import fs from 'fs';
import os from 'os';
import path from 'path';
import { hashPassword } from '../src/lib/password';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD_HASH = hashPassword('correct-horse-battery');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mersal-test-'));
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/mersal_test?schema=public';
