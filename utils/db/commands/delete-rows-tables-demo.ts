import {
  deleteAllUsers,
  getAllUsers,
} from '../base/crud-users';

import {
  deleteAllProducts,
  getAllProducts,
} from '../base/crud-products';
import { logger } from '../../logging/debug';

const log = logger('db');

/*
import {
  deleteAllTestData,
  getAllTestData,
} from '../base/crud-test-data';

import {
  deleteAllLocators,
  getAllLocators,
} from '../base/crud-locators';

import { 
  deleteAllGherkinSteps,
  getAllGherkinSteps
} from '../base/crud-gherkin-steps'; // Placeholder for future use
*/
/**
 * ============================================================
 * DELETE OPERATIONS
 * ============================================================
 */
async function deleteFromAllTables(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║                  DELETE OPERATIONS                         ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    log.info('🧹 DELETE all data in all tables ...');
    const deletedUsers = await deleteAllUsers();
    const deletedProducts = await deleteAllProducts();
//    const deletedTestData = await deleteAllTestData();
//    const deletedLocators = await deleteAllLocators();
//    const deletedGherkinSteps = await deleteAllGherkinSteps();

    log.info(`\n✅ Cleanup complete:`);
    log.info(`  - Deleted ${deletedUsers} users`);
    log.info(`  - Deleted ${deletedProducts} products`);
//    console.log(`  - Deleted ${deletedTestData} test data records`);
//    console.log(`  - Deleted ${deletedLocators} locators\n`);
    console

    // Verify deletion of Users
    log.info('\n🔍 Verifying deletion...');
    const remainingUsers = await getAllUsers();
    log.info(`Remaining users: ${remainingUsers.length}`, '\n');

    // Verify deletion of Products
    log.info('🔍 Verifying deletion...');
    const remainingProducts = await getAllProducts();
    log.info(`Remaining products: ${remainingProducts.length}`, '\n');
/*
    // Verify deletion of Test_data
    console.log('🔍 Verifying deletion...');
    const remainingTestData = await getAllTestData();
    console.log(`Remaining test records: ${remainingTestData.length}`, '\n');

    // Verify deletion of Locators
    console.log('🔍 Verifying deletion...');
    const remainingContainers = await getAllLocators();
    console.log(`Remaining containers: ${remainingContainers.length}`, '\n');
    
    // Gherkin_steps table cleanup verification can be added here in the future
    console.log('🔍 Verifying deletion...');
    const remainingGherkinSteps = await getAllGherkinSteps();
    console.log('Gherkin steps deletion verification not implemented yet.\n');
*/    

  } catch (error) {
    log.error('❌ Error during cleanup:', error);
  }
}

/**
 * ============================================================
 * MAIN - RUN ALL DELETE DEMONSTRATIONS
 * ============================================================
 */
async function main(): Promise<void> {
  try {
    await deleteFromAllTables();

    log.info('\n╔════════════════════════════════════════════════════════════╗');
    log.info('║            ✅ DELETE DEMONSTRATIONS COMPLETED                 ║');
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

export { deleteFromAllTables, deleteAllUsers, deleteAllProducts 
//  , deleteAllTestData, deleteAllLocators, deleteAllGherkinSteps, 
};
