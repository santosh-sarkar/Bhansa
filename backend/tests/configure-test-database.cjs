const path = require('node:path');
const process = require('node:process');

try {
  process.loadEnvFile(path.resolve(__dirname, '../.env'));
} catch {
  // CI may inject TEST_DATABASE_URL directly.
}

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL is required; refusing to run integration tests.');
}

const testDatabase = new URL(testDatabaseUrl);
if (!['localhost', '127.0.0.1', '::1'].includes(testDatabase.hostname) || testDatabase.port !== '5433') {
  throw new Error('TEST_DATABASE_URL must point to the isolated local test database on port 5433.');
}

// The Jest worker must use the same database that globalSetup migrates.
process.env.DATABASE_URL = testDatabaseUrl;
