import {
  createUsersTable,
  createProductsTable,
  createTestDataTable,
  createLocatorsTable,
  createGherkinStepsTable,
} from '../base/pg-database';

async function main(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║             CREATE ALL TABLES DEMONSTRATION                ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // console.log('🗂️  Creating all tables...\n');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    // console.log('\n✅ All tables created successfully!\n');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    process.exit(1);
  }
}

main();
