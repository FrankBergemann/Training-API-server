import { createUser } from '../base/crud-users';
import { logger } from '../../logging/debug';

const log = logger('db');


/**
 * ============================================================
 * EXAMPLE: USERS TABLE INSERT OPERATION
 * ============================================================
 */
async function demonstrateUserINSERT(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║           USERS TABLE INSERT OPERATION                       ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new users
    log.info('📝 CREATE - Adding new users...');
    const user1 = await createUser({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      age: 28,
      status: 'active',
    });
    log.debug('User 1:', user1, '\n');

    const user2 = await createUser({
      name: 'Bob Smith',
      email: 'bob@example.com',
      age: 35,
    });
    log.debug('User 2:', user2, '\n');

    const user3 = await createUser({
      name: 'Charlie Brown',
      email: 'charlie@example.com',
      age: 42,
      status: 'inactive',
    });
    log.debug('User 3:', user3, '\n');
  } catch (error) {
    log.error('❌ Error in user CRUD demo:', error);
  }
}

async function main(): Promise<void> {
  try {
    await demonstrateUserINSERT();

    log.info('\n╔════════════════════════════════════════════════════════════╗');
    log.info('║            ✅ ALL INSERT STATEMENTS COMPLETED              ║');
    log.info('╚════════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    log.error('❌ Fatal error:', error);
    process.exit(1);
  }
}


// Run if executed directly
if (require.main === module) {
  main();
}

export {
  demonstrateUserINSERT,
};
