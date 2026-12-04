import { createUser } from '../base/crud-users';

/**
 * ============================================================
 * EXAMPLE: USERS TABLE INSERT OPERATION
 * ============================================================
 */
async function demonstrateUserINSERT(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           USERS TABLE INSERT OPERATION                       ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new users
    // console.log('📝 CREATE - Adding new users...');
    const user1 = await createUser({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      age: 28,
      status: 'active',
    });
    // console.log('User 1:', user1, '\n');

    const user2 = await createUser({
      name: 'Bob Smith',
      email: 'bob@example.com',
      age: 35,
    });
    // console.log('User 2:', user2, '\n');

    const user3 = await createUser({
      name: 'Charlie Brown',
      email: 'charlie@example.com',
      age: 42,
      status: 'inactive',
    });
    // console.log('User 3:', user3, '\n');
  } catch (error) {
    console.error('❌ Error in user CRUD demo:', error);
  }
}

async function main(): Promise<void> {
  try {
    await demonstrateUserINSERT();

    // console.log('\n╔════════════════════════════════════════════════════════════╗');
    // console.log('║            ✅ ALL INSERT STATEMENTS COMPLETED              ║');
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
  demonstrateUserINSERT,
};
