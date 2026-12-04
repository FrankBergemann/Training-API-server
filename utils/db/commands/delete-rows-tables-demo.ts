import {
  deleteAllUsers,
  getAllUsers,
} from '../base/crud-users';

import {
  deleteAllProducts,
  getAllProducts,
} from '../base/crud-products';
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
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║                  DELETE OPERATIONS                         ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // console.log('🧹 DELETE all data in all tables ...');
    const deletedUsers = await deleteAllUsers();
    const deletedProducts = await deleteAllProducts();
//    const deletedTestData = await deleteAllTestData();
//    const deletedLocators = await deleteAllLocators();
//    const deletedGherkinSteps = await deleteAllGherkinSteps();

    // console.log(`\n✅ Cleanup complete:`);
    // console.log(`  - Deleted ${deletedUsers} users`);
    // console.log(`  - Deleted ${deletedProducts} products`);
//    console.log(`  - Deleted ${deletedTestData} test data records`);
//    console.log(`  - Deleted ${deletedLocators} locators\n`);
    console

    // Verify deletion of Users
    // console.log('\n🔍 Verifying deletion...');
    const remainingUsers = await getAllUsers();
    // console.log(`Remaining users: ${remainingUsers.length}`, '\n');

    // Verify deletion of Products
    // console.log('🔍 Verifying deletion...');
    const remainingProducts = await getAllProducts();
    // console.log(`Remaining products: ${remainingProducts.length}`, '\n');
/*
    // Verify deletion of Test_data
    // console.log('🔍 Verifying deletion...');
    const remainingTestData = await getAllTestData();
    // console.log(`Remaining test records: ${remainingTestData.length}`, '\n');

    // Verify deletion of Locators
    // console.log('🔍 Verifying deletion...');
    const remainingContainers = await getAllLocators();
    // console.log(`Remaining containers: ${remainingContainers.length}`, '\n');
    
    // Gherkin_steps table cleanup verification can be added here in the future
    // console.log('🔍 Verifying deletion...');
    const remainingGherkinSteps = await getAllGherkinSteps();
    // console.log('Gherkin steps deletion verification not implemented yet.\n');
*/    

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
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

    // console.log('\n╔════════════════════════════════════════════════════════════╗');
    // console.log('║            ✅ DELETE DEMONSTRATIONS COMPLETED                 ║');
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

export { deleteFromAllTables, deleteAllUsers, deleteAllProducts 
//  , deleteAllTestData, deleteAllLocators, deleteAllGherkinSteps, 
};
