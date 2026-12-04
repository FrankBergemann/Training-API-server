import {
  deleteAllUsers,
  getAllUsers,
} from '../base/crud-users';

/**
 * ============================================================
 * DELETE OPERATIONS
 * ============================================================
 */
async function deleteAllUsersMain(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║                  DELETE OPERATION                           ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // console.log('🧹 DELETE all data in all tables ...');
    const deletedUsers = await deleteAllUsers();

    // console.log(`\n✅ Cleanup complete:`);
    // console.log(`  - Deleted ${deletedUsers} users`);

    // Verify deletion of Users
    // console.log('\n🔍 Verifying deletion...');
    const remainingUsers = await getAllUsers();
    // console.log(`Remaining users: ${remainingUsers.length}`, '\n');

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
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

    // console.log('\n╔════════════════════════════════════════════════════════════╗');
    // console.log('║            ✅ DELETE USERS DEMONSTRATION COMPLETED                 ║');
    // console.log('╚════════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    console.error('❌ Fatal error:', error);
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
