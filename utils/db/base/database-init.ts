import { create } from 'domain';
import {
  createUsersTable,
  createProductsTable,
  createPurchasesTable,
  createTestDataTable,
  createLocatorsTable,
  createGherkinStepsTable,
  listTables,
  testDatabaseConnection,

} from './pg-database';
import { logger } from '../../logging/debug';

const log = logger('db');


/**
 * Example: Initialize database tables for Playwright testing
 * Run this script with: npx ts-node utils/database-init.ts
 */
async function initializeDatabase(): Promise<void> {
  log.info('🚀 Starting database initialization...\n');

  try {
    // Test connection first
    log.info('1️⃣  Testing database connection...');
    const isConnected = await testDatabaseConnection();
    if (!isConnected) {
      log.error('Failed to connect to database. Exiting.');
      process.exit(1);
    }
    log.info('');

    // Create tables
    log.info('2️⃣  Creating tables...');
    await createUsersTable();
    await createProductsTable();
    await createPurchasesTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable()
    log.info('');
    // List all tables
    log.info('3️⃣  Listing all tables in database:');
    const tables = await listTables();
    log.info(`Found ${tables.length} table(s)\n`);

    log.info('✅ Database initialization complete!');
  } catch (error) {
    log.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  initializeDatabase();
}

export { initializeDatabase };
