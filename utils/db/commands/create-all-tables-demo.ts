import {
  createUsersTable,
  createProductsTable,
  createTestDataTable,
  createLocatorsTable,
  createGherkinStepsTable,
} from '../base/pg-database';
import { logger } from '../../logging/debug';

const log = logger('db');


async function main(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║             CREATE ALL TABLES DEMONSTRATION                ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    log.info('🗂️  Creating all tables...\n');
    await createUsersTable();
    await createProductsTable();
    await createTestDataTable();
    await createLocatorsTable();
    await createGherkinStepsTable();
    log.info('\n✅ All tables created successfully!\n');
  } catch (error) {
    log.error('❌ Error creating tables:', error);
    process.exit(1);
  }
}

main();
