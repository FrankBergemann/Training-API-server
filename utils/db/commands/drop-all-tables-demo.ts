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

/**
 * Demo: Drop Table Operations
 * Run with: npx ts-node utils/drop-tables-demo.ts
 */
async function demonstrateDropOperations(): Promise<void> {
  // console.log('╔════════════════════════════════════════════════════════════╗');
  // console.log('║             DROP/DELETE TABLES DEMONSTRATION               ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // Test connection
    // console.log('1️⃣  Testing database connection...');
    const isConnected = await testDatabaseConnection();
    if (!isConnected) {
      console.error('Failed to connect to database. Exiting.');
      process.exit(1);
    }
    // console.log();

    // Create all tables
    // console.log('2️⃣  Creating all tables...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable
    // console.log();

    // List tables
    // console.log('3️⃣  Listing current tables...');
    let tables = await listTables();
    // console.log(`Total tables: ${tables.length}\n`);

    // DEMO 1: Drop a single table by name
    // console.log('════════════════════════════════════════════════════════════');
    // console.log('DEMO 1: Drop a single table by name');
    // console.log('════════════════════════════════════════════════════════════\n');

    // console.log('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    // console.log(`Tables before drop: ${tables.join(', ')}\n`);

    // console.log('🗑️  Dropping the "users" table...');
    await dropTable('users');
    tables = await listTables();
    // console.log(`Tables after drop: ${tables.join(', ')}\n`);

    // DEMO 2: Drop specific tables
    // console.log('════════════════════════════════════════════════════════════');
    // console.log('DEMO 2: Drop specific tables');
    // console.log('════════════════════════════════════════════════════════════\n');

    // console.log('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    // console.log(`Tables before drop: ${tables.join(', ')}\n`);

    // console.log('🗑️  Dropping "users" and "products" tables...');
    const result = await dropSpecificTables(['users', 'products']);
    // console.log(`Dropped: ${result.tables.join(', ')}`);
    // console.log(`Failed: ${result.failed.length === 0 ? 'none' : result.failed.join(', ')}\n`);

    tables = await listTables();
    // console.log(`Tables after drop: ${tables.join(', ')}\n`);

    // DEMO 3: Drop individual tables using dedicated functions
    // console.log('════════════════════════════════════════════════════════════');
    // console.log('DEMO 3: Drop individual tables using dedicated functions');
    // console.log('════════════════════════════════════════════════════════════\n');

    // console.log('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    // console.log(`Tables before drop: ${tables.join(', ')}\n`);

    // console.log('🗑️  Dropping users table...');
    await dropUsersTable();

    // console.log('🗑️  Dropping products table...');
    await dropProductsTable();

    tables = await listTables();
    // console.log(`Tables after drop: ${tables.join(', ')}\n`);

    // DEMO 4: Drop all tables at once
    // console.log('════════════════════════════════════════════════════════════');
    // console.log('DEMO 4: Drop all tables at once');
    // console.log('════════════════════════════════════════════════════════════\n');

    // console.log('📌 Creating tables again for demo...');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    tables = await listTables();
    // console.log(`Tables before drop: ${tables.join(', ')}\n`);

    // console.log('🗑️  Dropping ALL tables...');
    const allDropResult = await dropAllTables();
    // console.log(`Total tables dropped: ${allDropResult.droppedCount}`);
    // console.log(`Tables dropped: ${allDropResult.tables.join(', ')}\n`);

    tables = await listTables();
    // console.log(`Tables after drop: ${tables.length === 0 ? 'none' : tables.join(', ')}\n`);

    // Final verification
    // console.log('════════════════════════════════════════════════════════════');
    // console.log('✅ DROP OPERATIONS DEMONSTRATION COMPLETE');
    // console.log('════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Error during demonstration:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  demonstrateDropOperations();
}

export { demonstrateDropOperations };
