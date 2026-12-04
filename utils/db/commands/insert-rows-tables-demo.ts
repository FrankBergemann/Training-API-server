import { createUser } from '../base/crud-users';
import { createProduct } from '../base/crud-products';
//import { createTestData } from '../base/crud-test-data';
//import { createLocator } from '../base/crud-locators';
//import { loadGherkinStepsFromFeatures } from '../base/crud-gherkin-steps';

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

/**
 * ============================================================
 * EXAMPLE: PRODUCTS TABLE INSERT OPERATIONS
 * ============================================================
 */
async function demonstrateProductINSERT(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           PRODUCTS TABLE INSERT OPERATION                   ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new products
    // console.log('📝 INSERT - Adding new products...');
    const product1 = await createProduct({
      product_name: 'Laptop Pro',
      sku: 'LAPTOP-001',
      price: 1299.99,
      quantity: 50,
      category: 'Electronics',
    });
    // console.log('Product 1:', product1, '\n');

    const product2 = await createProduct({
      product_name: 'USB-C Cable',
      sku: 'CABLE-USB-001',
      price: 19.99,
      quantity: 200,
      category: 'Accessories',
    });
    // console.log('Product 2:', product2, '\n');

    const product3 = await createProduct({
      product_name: 'Wireless Mouse',
      sku: 'MOUSE-001',
      price: 29.99,
      quantity: 150,
      category: 'Accessories',
    });
    // console.log('Product 3:', product3, '\n');
  } catch (error) {
    console.error('❌ Error in product CRUD demo:', error);
  }
}

/**
 * ============================================================
 * EXAMPLE: TEST_DATA TABLE INSERT OPERATION
 * ============================================================
 */
/*
async function demonstrateTestDataINSERT(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║          TEST_DATA TABLE INSERT OPERATION                    ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // INSERT - Add test data records
    // console.log('📝 INSERT - Adding test data records...');
    const testData1 = await createTestData({
      test_name: 'login_test',
      test_value: 'admin@test.com',
      test_number: 1,
      description: 'Test admin login functionality',
      status: 'passed',
    });
    // console.log('Test Data 1:', testData1, '\n');

    const testData2 = await createTestData({
      test_name: 'form_validation',
      test_value: 'invalid_email',
      test_number: 2,
      description: 'Test email validation on signup form',
      status: 'pending',
    });
    // console.log('Test Data 2:', testData2, '\n');

    const testData3 = await createTestData({
      test_name: 'api_response',
      test_value: '{"status":"ok"}',
      test_number: 200,
      description: 'Test API endpoint response',
      status: 'passed',
    });
    // console.log('Test Data 3:', testData3, '\n');
  } catch (error) {
    console.error('❌ Error in test data CRUD demo:', error);
  }
}
*/
/**
 * ============================================================
 * EXAMPLE: LOCATORS TABLE INSERT OPERATION
 * ============================================================
 */
/*
async function demonstrateLocatorINSERT(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           LOCATORS TABLE INSERT OPERATION                    ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // Helper function to generate random 4-digit number
    const generateRandomFourDigit = (): number => Math.floor(Math.random() * 9000) + 1000;

    // CREATE - Add new locators with random page variables
    // console.log('📝 INSERT - Adding new locators...');
    const locator1 = await createLocator({
      page: 'HomePage',
      page_variable: `homeButton_${generateRandomFourDigit()}`,
      page_locator: '#home-btn >> text=Home',
    });
    // console.log('Locator 1:', locator1, '\n');

    const locator2 = await createLocator({
      page: 'LoginPage',
      page_variable: `loginForm_${generateRandomFourDigit()}`,
      page_locator: '#login-form >> input[name="username"]',
    });
    // console.log('Locator 2:', locator2, '\n');

    const locator3 = await createLocator({
      page: 'CheckoutPage',
      page_variable: `submitBtn_${generateRandomFourDigit()}`,
      page_locator: 'button[type=submit] >> text=Complete Purchase',
    });
    // console.log('Locator 3:', locator3, '\n');
  } catch (error) {
    console.error('❌ Error in locator INSERT demo:', error);
  }
}
*/
/**
 * ============================================================
 * CLEANUP OPERATIONS - no cleanup in this demo, but placeholder
 * ============================================================
 */
/*
async function cleanup(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║                  CLEANUP OPERATIONS                         ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // console.log('🧹 Cleaning up test data...');
    const deletedUsers = await deleteAllUsers();
    const deletedProducts = await deleteAllProducts();
    const deletedTestData = await deleteAllTestData();

    // console.log(`\n✅ Cleanup complete:`);
    // console.log(`  - Deleted ${deletedUsers} users`);
    // console.log(`  - Deleted ${deletedProducts} products`);
    // console.log(`  - Deleted ${deletedTestData} test data records`);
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
    await demonstrateUserINSERT();
    await demonstrateProductINSERT();
//    await demonstrateTestDataINSERT();
//    await demonstrateLocatorINSERT();
//    await loadGherkinStepsFromFeatures();
//    await cleanup();

    // console.log('\n╔════════════════════════════════════════════════════════════╗');
    // console.log('║            ✅ ALL DEMONSTRATIONS COMPLETED                 ║');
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
  demonstrateProductINSERT,
//  demonstrateTestDataINSERT,
//  demonstrateLocatorINSERT,
//  loadGherkinStepsFromFeatures
//  cleanup,
};
