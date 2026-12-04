import { Pool } from 'pg';
import {
  createUsersTable,
  createProductsTable,
  createTestDataTable,
  createLocatorsTable,
  createGherkinStepsTable,
} from '../base/pg-database';

async function resetDatabase(): Promise<void> {
  const pool = new Pool({
    user: process.env.DB_USER || 'postgress',
    password: process.env.DB_PASSWORD || 'postgress',
    host: process.env.DB_HOST || 'db',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'playwright_db',
  });

  try {
    // Drop gherkin_steps table first (if it exists)
    await pool.query('DROP TABLE IF EXISTS gherkin_steps CASCADE;');
    // console.log('✓ Dropped gherkin_steps table');
  } catch (error) {
    console.error('Error dropping gherkin_steps:', error);
  } finally {
    await pool.end();
  }
}

async function main(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║            RESET DATABASE & CREATE ALL TABLES             ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // console.log('🗂️  Resetting database...\n');
    await resetDatabase();
    
    // console.log('\n🗂️  Creating all tables...\n');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    // console.log('\n✅ Database reset and all tables created successfully!\n');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

main();
