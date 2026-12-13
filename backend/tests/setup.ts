import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_taskflow_minimum_32_chars';
process.env.COOKIE_NAME = process.env.COOKIE_NAME || 'taskflow_token';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://taskflow:taskflow_dev_password@localhost:5432/taskflow?schema=public';

