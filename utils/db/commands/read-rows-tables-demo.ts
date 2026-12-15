import {
  createUser,
  getUserById,
  getUserByEmail,
  getAllUsers,
  getUsersByStatus,
  updateUser,
  deleteUser,
  deleteAllUsers,
  type User,
} from '../base/crud-users';

import {
  createProduct,
  getProductById,
  getProductBySku,
  getAllProducts,
  getProductsByCategory,
  updateProduct,
  deleteProduct,
  deleteAllProducts,
  type Product,
} from '../base/crud-products';
import { logger } from '../../logging/debug';

const log = logger('db');

/*
import {
  createTestData,
  getTestDataById,
  getTestDataByName,
  getAllTestData,
  getTestDataByStatus,
  updateTestData,
  deleteTestData,
  deleteAllTestData,
  type TestData,
} from '../base/crud-test-data';
*/

/**
 * ============================================================
 * EXAMPLE: USERS TABLE READ OPERATIONS
 * ============================================================
 */
async function demonstrateUserREAD(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║           USERS TABLE READ OPERATIONS                       ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {

    // READ - Get all users
    log.info('🔍 READ - Getting all users...');
    const allUsers = await getAllUsers(10, 0);
    log.debug('All users:', allUsers, '\n');

    // READ - Get by status
    log.info('🔍 READ - Getting active users...');
    const activeUsers = await getUsersByStatus('active');
    log.debug('Active users:', activeUsers, '\n');

  } catch (error) {
    log.error('❌ Error in user READ demo:', error);
  }
}

/**
 * ============================================================
 * EXAMPLE: PRODUCTS TABLE READ OPERATIONS
 * ============================================================
 */
async function demonstrateProductREAD(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║           PRODUCTS TABLE READ OPERATIONS                    ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // READ - Get all products
    log.info('🔍 READ - Getting all products...');
    const allProducts = await getAllProducts();
    log.debug('All products:', allProducts, '\n');
  } catch (error) {
    log.error('❌ Error in product READ demo:', error);
  }
}
/**
 * ============================================================
 * EXAMPLE: TEST_DATA TABLE READ OPERATIONS
 * ============================================================
 */
async function demonstrateTestDataREAD(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║          TEST_DATA TABLE READ OPERATIONS                    ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');
/*
  try {
    // READ - Get all test data
    console.log('🔍 READ - Getting all test data...');
    const allTestData = await getAllTestData();
    console.log('All test data:', allTestData, '\n')

  } catch (error) {
    console.error('❌ Error in test data READ demo:', error);
  }
}
*/
/**
 * ============================================================
 * CLEANUP OPERATIONS
 * ============================================================
 */
/*
async function cleanup(): Promise<void> {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║                  CLEANUP OPERATIONS                         ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    console.log('🧹 Cleaning up test data...');
    const deletedUsers = await deleteAllUsers();
    const deletedProducts = await deleteAllProducts();
    const deletedTestData = await deleteAllTestData();

    console.log(`\n✅ Cleanup complete:`);
    console.log(`  - Deleted ${deletedUsers} users`);
    console.log(`  - Deleted ${deletedProducts} products`);
    console.log(`  - Deleted ${deletedTestData} test data records`);
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }
}
*/
/**
 * ============================================================
 * MAIN - RUN ALL DEMONSTRATIONS
 * ============================================================
 */
async function main(): Promise<void> {
  try {
    await demonstrateUserREAD();
    await demonstrateProductREAD();
//    await demonstrateTestDataREAD();
//    await cleanup();

    log.info('\n╔════════════════════════════════════════════════════════════╗');
    log.info('║            ✅ ALL DEMONSTRATIONS COMPLETED                 ║');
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
/*
export {
  demonstrateUserREAD,
  demonstrateProductREAD,
//  demonstrateTestDataREAD,
//  cleanup,
};
*/
}