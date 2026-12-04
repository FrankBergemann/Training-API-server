import { createUser, updateUser } from '../base/crud-users';
import { createProduct, updateProduct } from '../base/crud-products';
//import { createTestData, updateTestData } from '../base/crud-test-data';
import { randomInt } from 'crypto';

/**
 * ============================================================
 * EXAMPLE: USERS TABLE UPDATE OPERATIONS
 * ============================================================
 */
async function demonstrateUserUPDATE(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           USERS TABLE UPDATE OPERATIONS                       ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new users
    // console.log('📝 CREATE - Adding new users...');
    const rnd : number = randomFourDigit();
    const user1 = await createUser({
      name: `Alice Johnson${rnd}`,
      email: `alice${rnd}@example.com`,
      age: 28,
      status: 'active',
    });
    // console.log('User 1:', user1, '\n');

    // UPDATE - Modify user
    // console.log('✏️  UPDATE - Updating user...');
    const updatedUser = await updateUser(user1.id!, {
      age: 29,
      status: 'inactive',
    });
    // console.log('Updated user:', updatedUser, '\n');

  } catch (error) {
    console.error('❌ Error in user UPDATE demo:', error);
  }
}

/**
 * ============================================================
 * EXAMPLE: PRODUCTS TABLE UPDATE OPERATIONS
 * ============================================================
 */
async function demonstrateProductUPDATE(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           PRODUCTS TABLE UPDATE OPERATIONS                    ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new products
    // console.log('📝 CREATE - Adding new products...');
    const rnd : number = randomFourDigit();
    const product1 = await createProduct({
      product_name: `Laptop Pro${rnd}`,
      sku: `Laptop Pro-010-${rnd}`,
      price: 1299.99,
      quantity: 50,
      category: 'Electronics',
    });
    // console.log('Product 1:', product1, '\n');

    // UPDATE - Modify product
    // console.log('✏️  UPDATE - Updating product quantity...');
    const updatedProduct = await updateProduct(product1.id!, {
      quantity: 45,
      price: 139999,
    });
    // console.log('Updated product:', updatedProduct, '\n');

  } catch (error) {
    console.error('❌ Error in product UPDATE demo:', error);
  }
}

/**
 * ============================================================
 * EXAMPLE: TEST_DATA TABLE UPDATE OPERATIONS
 * ============================================================
 */
/*
async function demonstrateTestDataUPDATE(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║          TEST_DATA TABLE UPDATE OPERATIONS                    ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add test data records
    // console.log('📝 CREATE - Adding test data records...');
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

    // UPDATE - Modify test data
    // console.log('✏️  UPDATE - Updating test data...');
    const updatedTestData = await updateTestData(testData2.id!, {
      status: 'passed',
      test_value: 'test@example.com',
    });
    // console.log('Updated test data:', updatedTestData, '\n');

  } catch (error) {
    console.error('❌ Error in test data UPDATE demo:', error);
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
    await demonstrateUserUPDATE();
    await demonstrateProductUPDATE();
//    await demonstrateTestDataUPDATE();
//    await cleanup();

    // console.log('\n╔════════════════════════════════════════════════════════════╗');
    // console.log('║            ✅ ALL DEMONSTRATIONS COMPLETED                 ║');
    // console.log('╚════════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

function randomFourDigit(): number {
  return randomInt(1000, 10000); // upper bound is exclusive
}

// Run if executed directly
if (require.main === module) {
  main();
}

export {
  demonstrateUserUPDATE,
  demonstrateProductUPDATE,
//  demonstrateTestDataUPDATE,
//  cleanup,
};
