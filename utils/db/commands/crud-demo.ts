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
 * EXAMPLE: USERS TABLE CRUD OPERATIONS
 * ============================================================
 */
async function demonstrateUserCRUD(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           USERS TABLE CRUD OPERATIONS                       ║');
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

    // READ - Get by ID
    // console.log('🔍 READ - Getting user by ID...');
    const fetchedUser = await getUserById(user1.id!);
    // console.log('User fetched by ID:', fetchedUser, '\n');

    // READ - Get by email
    // console.log('🔍 READ - Getting user by email...');
    const userByEmail = await getUserByEmail('bob@example.com');
    // console.log('User fetched by email:', userByEmail, '\n');

    // READ - Get all users
    // console.log('🔍 READ - Getting all users...');
    const allUsers = await getAllUsers(10, 0);
    // console.log('All users:', allUsers, '\n');

    // READ - Get by status
    // console.log('🔍 READ - Getting active users...');
    const activeUsers = await getUsersByStatus('active');
    // console.log('Active users:', activeUsers, '\n');

    // UPDATE - Modify user
    // console.log('✏️  UPDATE - Updating user...');
    const updatedUser = await updateUser(user1.id!, {
      age: 29,
      status: 'inactive',
    });
    // console.log('Updated user:', updatedUser, '\n');

    // DELETE - Delete single user
    // console.log('🗑️  DELETE - Deleting a user...');
    const deleted = await deleteUser(user3.id!);
    // console.log(`Deletion result: ${deleted}`, '\n');

    // Verify deletion
    // console.log('🔍 Verifying deletion...');
    const remainingUsers = await getAllUsers();
    // console.log(`Remaining users: ${remainingUsers.length}`, '\n');

  } catch (error) {
    console.error('❌ Error in user CRUD demo:', error);
  }
}

/**
 * ============================================================
 * EXAMPLE: PRODUCTS TABLE CRUD OPERATIONS
 * ============================================================
 */
async function demonstrateProductCRUD(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║           PRODUCTS TABLE CRUD OPERATIONS                    ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new products
    // console.log('📝 CREATE - Adding new products...');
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

    // READ - Get by ID
    // console.log('🔍 READ - Getting product by ID...');
    const fetchedProduct = await getProductById(product1.id!);
    // console.log('Product fetched by ID:', fetchedProduct, '\n');

    // READ - Get by SKU
    // console.log('🔍 READ - Getting product by SKU...');
    const productBySku = await getProductBySku('CABLE-USB-001');
    // console.log('Product fetched by SKU:', productBySku, '\n');

    // READ - Get all products
    // console.log('🔍 READ - Getting all products...');
    const allProducts = await getAllProducts();
    // console.log('All products:', allProducts, '\n');

    // READ - Get by category
    // console.log('🔍 READ - Getting products by category (Accessories)...');
    const accessories = await getProductsByCategory('Accessories');
    // console.log('Accessories:', accessories, '\n');

    // UPDATE - Modify product
    // console.log('✏️  UPDATE - Updating product quantity...');
    const updatedProduct = await updateProduct(product1.id!, {
      quantity: 45,
      price: 139999,
    });
    // console.log('Updated product:', updatedProduct, '\n');

    // DELETE - Delete single product
    // console.log('🗑️  DELETE - Deleting a product...');
    const deleted = await deleteProduct(product3.id!);
    // console.log(`Deletion result: ${deleted}`, '\n');

    // Verify deletion
    // console.log('🔍 Verifying deletion...');
    const remainingProducts = await getAllProducts();
    // console.log(`Remaining products: ${remainingProducts.length}`, '\n');

  } catch (error) {
    console.error('❌ Error in product CRUD demo:', error);
  }
}

/**
 * ============================================================
 * EXAMPLE: TEST_DATA TABLE CRUD OPERATIONS
 * ============================================================
 */
/*
async function demonstrateTestDataCRUD(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║          TEST_DATA TABLE CRUD OPERATIONS                    ║');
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

    const testData3 = await createTestData({
      test_name: 'api_response',
      test_value: '{"status":"ok"}',
      test_number: 200,
      description: 'Test API endpoint response',
      status: 'passed',
    });
    // console.log('Test Data 3:', testData3, '\n');

    // READ - Get by ID
    // console.log('🔍 READ - Getting test data by ID...');
    const fetchedTestData = await getTestDataById(testData1.id!);
    // console.log('Test data fetched by ID:', fetchedTestData, '\n');

    // READ - Get by test name
    // console.log('🔍 READ - Getting test data by name (login_test)...');
    const loginTests = await getTestDataByName('login_test');
    // console.log('Login tests:', loginTests, '\n');

    // READ - Get all test data
    // console.log('🔍 READ - Getting all test data...');
    const allTestData = await getAllTestData();
    // console.log('All test data:', allTestData, '\n');

    // READ - Get by status
    // console.log('🔍 READ - Getting passed tests...');
    const passedTests = await getTestDataByStatus('passed');
    // console.log('Passed tests:', passedTests, '\n');

    // UPDATE - Modify test data
    // console.log('✏️  UPDATE - Updating test data...');
    const updatedTestData = await updateTestData(testData2.id!, {
      status: 'passed',
      test_value: 'test@example.com',
    });
    // console.log('Updated test data:', updatedTestData, '\n');

    // DELETE - Delete single test data
    // console.log('🗑️  DELETE - Deleting test data...');
    const deleted = await deleteTestData(testData3.id!);
    // console.log(`Deletion result: ${deleted}`, '\n');

    // Verify deletion
    // console.log('🔍 Verifying deletion...');
    const remainingTestData = await getAllTestData();
    // console.log(`Remaining test records: ${remainingTestData.length}`, '\n');

  } catch (error) {
    console.error('❌ Error in test data CRUD demo:', error);
  }
}
*/
/**
 * ============================================================
 * CLEANUP OPERATIONS
 * ============================================================
 */
async function cleanup(): Promise<void> {
  // console.log('\n╔════════════════════════════════════════════════════════════╗');
  // console.log('║                  CLEANUP OPERATIONS                         ║');
  // console.log('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // console.log('🧹 Cleaning up test data...');
    const deletedUsers = await deleteAllUsers();
    const deletedProducts = await deleteAllProducts();
//    const deletedTestData = await deleteAllTestData();

    // console.log(`\n✅ Cleanup complete:`);
    // console.log(`  - Deleted ${deletedUsers} users`);
    // console.log(`  - Deleted ${deletedProducts} products`);
//    console.log(`  - Deleted ${deletedTestData} test data records`);
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }
}

/**
 * ============================================================
 * MAIN - RUN ALL DEMONSTRATIONS
 * ============================================================
 */
async function main(): Promise<void> {
  try {
    await demonstrateUserCRUD();
    await demonstrateProductCRUD();
//    await demonstrateTestDataCRUD();
    await cleanup();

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
  demonstrateUserCRUD,
  demonstrateProductCRUD,
//  demonstrateTestDataCRUD,
  cleanup,
};
