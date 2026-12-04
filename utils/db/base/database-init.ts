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

/**
 * Example: Initialize database tables for Playwright testing
 * Run this script with: npx ts-node utils/database-init.ts
 */
async function initializeDatabase(): Promise<void> {
  // console.log('🚀 Starting database initialization...\n');

  try {
    // Test connection first
    // console.log('1️⃣  Testing database connection...');
    const isConnected = await testDatabaseConnection();
    if (!isConnected) {
      console.error('Failed to connect to database. Exiting.');
      process.exit(1);
    }
    // console.log();

    // Create tables
    // console.log('2️⃣  Creating tables...');
    await createUsersTable();
    await createProductsTable();
    await createPurchasesTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable()
    // console.log();
    // List all tables
    // console.log('3️⃣  Listing all tables in database:');
    const tables = await listTables();
    // console.log(`Found ${tables.length} table(s)\n`);

    // console.log('✅ Database initialization complete!');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  initializeDatabase();
}

export { initializeDatabase };
