import {
  deleteAllUsers,
  getAllUsers,
} from '../base/crud-users';
import { logger } from '../../logging/debug';

const log = logger('db');


/**
 * ============================================================
 * DELETE OPERATIONS
 * ============================================================
 */
async function deleteAllUsersMain(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║                  DELETE OPERATION                           ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    log.info('🧹 DELETE all data in all tables ...');
    const deletedUsers = await deleteAllUsers();

    log.info(`\n✅ Cleanup complete:`);
    log.info(`  - Deleted ${deletedUsers} users`);

    // Verify deletion of Users
    log.info('\n🔍 Verifying deletion...');
    const remainingUsers = await getAllUsers();
    log.info(`Remaining users: ${remainingUsers.length}`, '\n');

  } catch (error) {
    log.error('❌ Error during cleanup:', error);
  }
}

/**
 * ============================================================
 * MAIN - RUN USER DELETE DEMONSTRATION
 * ============================================================
 */
async function main(): Promise<void> {
  try {
    await deleteAllUsersMain();

    log.info('\n╔════════════════════════════════════════════════════════════╗');
    log.info('║            ✅ DELETE USERS DEMONSTRATION COMPLETED                 ║');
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
  deleteAllUsersMain,
};
