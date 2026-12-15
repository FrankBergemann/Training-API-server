import { createPurchase } from '../base/crud-purchases';
import { getUserByName } from '../base/crud-users';
import { getProductBySku } from '../base/crud-products';
import { logger } from '../../logging/debug';

const log = logger('db');


/**
 * ============================================================
 * EXAMPLE: PURCHASES TABLE INSERT OPERATION
 * Requires the standard users (insert-rows-users-demo.ts) and
 * products (insert-rows-products-demo.ts) to exist
 * ============================================================
 */
async function demonstratePurchaseINSERT(): Promise<void> {
  log.info('\n╔════════════════════════════════════════════════════════════╗');
  log.info('║           PURCHASES TABLE INSERT OPERATION                  ║');
  log.info('╚════════════════════════════════════════════════════════════╝\n');

  try {
    const alice = await getUserByName('Alice Johnson');
    const bob = await getUserByName('Bob Smith');
    const laptop = await getProductBySku('LAPTOP-001');
    const cable = await getProductBySku('CABLE-USB-001');
    const mouse = await getProductBySku('MOUSE-001');

    if (!alice?.id || !bob?.id || !laptop?.id || !cable?.id || !mouse?.id) {
      throw new Error('Standard users and products must exist before inserting purchases');
    }

    // CREATE - Add new purchases (category and total_price are derived from the product)
    log.info('📝 INSERT - Adding new purchases...');
    const purchase1 = await createPurchase({ user_id: alice.id, product_id: laptop.id, quantity: 1 });
    log.debug('Purchase 1:', purchase1, '\n');

    const purchase2 = await createPurchase({ user_id: alice.id, product_id: cable.id, quantity: 2 });
    log.debug('Purchase 2:', purchase2, '\n');

    const purchase3 = await createPurchase({ user_id: bob.id, product_id: mouse.id, quantity: 1 });
    log.debug('Purchase 3:', purchase3, '\n');
  } catch (error) {
    log.error('❌ Error in purchase CRUD demo:', error);
  }
}

async function main(): Promise<void> {
  try {
    await demonstratePurchaseINSERT();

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
  demonstratePurchaseINSERT,
};
