import { createProduct } from '../base/crud-products';

/**
 * ============================================================
 * EXAMPLE: PRODUCTS TABLE INSERT OPERATION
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

async function main(): Promise<void> {
  try {
    await demonstrateProductINSERT();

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
  demonstrateProductINSERT,
};
