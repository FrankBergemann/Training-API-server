import { createProduct } from '../base/crud-products';
import { logger } from '../../logging/debug';

const log = logger('db');


/**
 * ============================================================
 * EXAMPLE: PRODUCTS TABLE INSERT OPERATION
 * ============================================================
 */
async function demonstrateProductINSERT(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║           PRODUCTS TABLE INSERT OPERATION                   ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    // CREATE - Add new products
    log.info('📝 INSERT - Adding new products...');
    const product1 = await createProduct({
      product_name: 'Laptop Pro',
      sku: 'LAPTOP-001',
      price: 1299.99,
      quantity: 50,
      category: 'Electronics',
    });
    log.debug('Product 1:', product1, '\n');

    const product2 = await createProduct({
      product_name: 'USB-C Cable',
      sku: 'CABLE-USB-001',
      price: 19.99,
      quantity: 200,
      category: 'Accessories',
    });
    log.debug('Product 2:', product2, '\n');

    const product3 = await createProduct({
      product_name: 'Wireless Mouse',
      sku: 'MOUSE-001',
      price: 29.99,
      quantity: 150,
      category: 'Accessories',
    });
    log.debug('Product 3:', product3, '\n');
  } catch (error) {
    log.error('❌ Error in product CRUD demo:', error);
  }
}

async function main(): Promise<void> {
  try {
    await demonstrateProductINSERT();

    log.info('\n╔════════════════════════════════════════════════════════════╗');
    log.info('║            ✅ ALL INSERT STATEMENTS COMPLETED              ║');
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
  demonstrateProductINSERT,
};
