import {
  createUsersTable,
  createProductsTable,
  createTestDataTable,
  createLocatorsTable,
   createGherkinStepsTable,
  testDatabaseConnection,
  listTables,
  dropTable,
  dropAllTables,
  dropSpecificTables,
  dropUsersTable,
  dropProductsTable,
  dropTestDataTable,
  dropLocatorsTable,
  dropGherkinStepsTable

} from '../base/pg-database';
import { logger } from '../../logging/debug';

const log = logger('db');


/**
 * Demo: Drop Table Operations
 * Run with: npx ts-node utils/drop-tables-demo.ts
 */
async function demonstrateDropOperations(): Promise<void> {
  log.info('╔════════════════════════════════════════════════════════════╗');
  log.info('║             DROP/DELETE TABLES DEMONSTRATION               ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // Test connection
    log.info('1️⃣  Testing database connection...');
    const isConnected = await testDatabaseConnection();
    if (!isConnected) {
      log.error('Failed to connect to database. Exiting.');
      process.exit(1);
    }
    log.info('');

    // Create all tables
    log.info('2️⃣  Creating all tables...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable
    log.info('');

    // List tables
    log.info('3️⃣  Listing current tables...');
    let tables = await listTables();
    log.info(`Total tables: ${tables.length}\n`);

    // DEMO 1: Drop a single table by name
    log.info('════════════════════════════════════════════════════════════');
    log.info('DEMO 1: Drop a single table by name');
    log.info('════════════════════════════════════════════════════════════\n');

    log.info('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    log.info(`Tables before drop: ${tables.join(', ')}\n`);

    log.info('🗑️  Dropping the "users" table...');
    await dropTable('users');
    tables = await listTables();
    log.info(`Tables after drop: ${tables.join(', ')}\n`);

    // DEMO 2: Drop specific tables
    log.info('════════════════════════════════════════════════════════════');
    log.info('DEMO 2: Drop specific tables');
    log.info('════════════════════════════════════════════════════════════\n');

    log.info('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    log.info(`Tables before drop: ${tables.join(', ')}\n`);

    log.info('🗑️  Dropping "users" and "products" tables...');
    const result = await dropSpecificTables(['users', 'products']);
    log.info(`Dropped: ${result.tables.join(', ')}`);
    log.info(`Failed: ${result.failed.length === 0 ? 'none' : result.failed.join(', ')}\n`);

    tables = await listTables();
    log.info(`Tables after drop: ${tables.join(', ')}\n`);

    // DEMO 3: Drop individual tables using dedicated functions
    log.info('════════════════════════════════════════════════════════════');
    log.info('DEMO 3: Drop individual tables using dedicated functions');
    log.info('════════════════════════════════════════════════════════════\n');

    log.info('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    log.info(`Tables before drop: ${tables.join(', ')}\n`);

    log.info('🗑️  Dropping users table...');
    await dropUsersTable();

    log.info('🗑️  Dropping products table...');
    await dropProductsTable();

    tables = await listTables();
    log.info(`Tables after drop: ${tables.join(', ')}\n`);

    // DEMO 4: Drop all tables at once
    log.info('════════════════════════════════════════════════════════════');
    log.info('DEMO 4: Drop all tables at once');
    log.info('════════════════════════════════════════════════════════════\n');

    log.info('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    log.info(`Tables before drop: ${tables.join(', ')}\n`);

    log.info('🗑️  Dropping ALL tables...');
    const allDropResult = await dropAllTables();
    log.info(`Total tables dropped: ${allDropResult.droppedCount}`);
    log.info(`Tables dropped: ${allDropResult.tables.join(', ')}\n`);

    tables = await listTables();
    log.info(`Tables after drop: ${tables.length === 0 ? 'none' : tables.join(', ')}\n`);

    // Final verification
    log.info('════════════════════════════════════════════════════════════');
    log.info('✅ DROP OPERATIONS DEMONSTRATION COMPLETE');
    log.info('════════════════════════════════════════════════════════════\n');

  } catch (error) {
    log.error('❌ Error during demonstration:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  demonstrateDropOperations();
}

export { demonstrateDropOperations };
