import { createSupermarketDatabasePool as createDatabasePool } from './pg-database';

/**
 * Purchase type for database operations
 * category is set by the purchases_set_category trigger from the referenced product,
 * total_price is computed as products.price * quantity
 */
export interface Purchase {
  id?: number;
  user_id: number;
  product_id: number;
  category?: string;
  quantity: number;
  total_price?: number;
  created_at?: Date;
}

/**
 * ============================================================
 * PURCHASES TABLE CRUD OPERATIONS
 * ============================================================
 */

/**
 * Create a new purchase
 * @param purchase - Purchase object with required fields (user_id, product_id, quantity)
 * @returns Created purchase with generated id, category, total_price and created_at
 */
export async function createPurchase(purchase: Purchase): Promise<Purchase> {
  const pool = createDatabasePool();

  try {
    // category is filled in by the trigger; a missing product makes the trigger raise a foreign key violation
    const query = `
      INSERT INTO purchases (user_id, product_id, quantity, total_price)
      VALUES ($1, $2::integer, $3::integer, (SELECT price FROM products WHERE id = $2::integer) * $3::integer)
      RETURNING id, user_id, product_id, category, quantity, total_price, created_at;
    `;

    const values = [purchase.user_id, purchase.product_id, purchase.quantity];

    const result = await pool.query(query, values);
    // console.log(`✓ Purchase created: product ${purchase.product_id} by user ${purchase.user_id} (ID: ${result.rows[0].id})`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error creating purchase:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get a purchase by ID
 * @param purchaseId - Purchase ID to retrieve
 * @returns Purchase object or null if not found
 */
export async function getPurchaseById(purchaseId: number): Promise<Purchase | null> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM purchases WHERE id = $1;';
    const result = await pool.query(query, [purchaseId]);

    if (result.rows.length === 0) {
      // console.log(`⚠ Purchase with ID ${purchaseId} not found`);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('✗ Error fetching purchase:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get all purchases with optional filtering
 * @param limit - Maximum number of purchases to return
 * @param offset - Number of records to skip
 * @returns Array of purchases
 */
export async function getAllPurchases(limit: number = 100, offset: number = 0, category?: string): Promise<Purchase[]> {
  const pool = createDatabasePool();

  try {
    // category undefined: purchases of all categories
    const query = `
      SELECT * FROM purchases
      WHERE $3::text IS NULL OR category = $3
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2;
    `;

    const result = await pool.query(query, [limit, offset, category ?? null]);
    // console.log(`✓ Retrieved ${result.rows.length} purchases` + (category === undefined ? '' : ` in category '${category}'`));
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching all purchases:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get purchases of a user
 * @param userId - User ID to filter by
 * @returns Array of purchases of the user
 */
export async function getPurchasesByUserId(userId: number): Promise<Purchase[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM purchases WHERE user_id = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [userId]);
    // console.log(`✓ Found ${result.rows.length} purchases of user ${userId}`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching purchases by user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get purchases of a product
 * @param productId - Product ID to filter by
 * @returns Array of purchases of the product
 */
export async function getPurchasesByProductId(productId: number): Promise<Purchase[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM purchases WHERE product_id = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [productId]);
    // console.log(`✓ Found ${result.rows.length} purchases of product ${productId}`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching purchases by product:', error);
    throw error;
  } finally {
    await pool.end();
  }
}


/**
 * Get the total quantity of all purchases with the given user_id
 * @param userId - User id
 * @returns Sum of the quantity column, 0 if there are no purchases
 */
export async function getPurchasedQuantityByUserId(userId: number): Promise<number> {
  const pool = createDatabasePool();

  try {
    // SUM over integers is a bigint, which pg returns as a string
    const query = 'SELECT COALESCE(SUM(quantity), 0) AS quantity FROM purchases WHERE user_id = $1;';
    const result = await pool.query(query, [userId]);
    // console.log(`✓ User ${userId} has a purchased quantity of ${result.rows[0].quantity}`);
    return parseInt(result.rows[0].quantity);
  } catch (error) {
    console.error('✗ Error summing purchased quantity by user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get the total quantity of all purchases with the given product_id
 * @param productId - Product id
 * @returns Sum of the quantity column, 0 if there are no purchases
 */
export async function getPurchasedQuantityByProductId(productId: number): Promise<number> {
  const pool = createDatabasePool();

  try {
    // SUM over integers is a bigint, which pg returns as a string
    const query = 'SELECT COALESCE(SUM(quantity), 0) AS quantity FROM purchases WHERE product_id = $1;';
    const result = await pool.query(query, [productId]);
    // console.log(`✓ Product ${productId} has a purchased quantity of ${result.rows[0].quantity}`);
    return parseInt(result.rows[0].quantity);
  } catch (error) {
    console.error('✗ Error summing purchased quantity by product:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Sort order of the per-user, per-product-name and per-category sums: quantity and/or revenue, each ascending or descending
 */
export type QuantitySort = { field: 'quantity' | 'revenue'; descending: boolean }[];

const QUANTITY_SORT_FIELDS = ['quantity', 'revenue'];

/**
 * ORDER BY clause for a QuantitySort, followed by the tie breaker (the name column)
 * The fields are checked against a fixed list, as they are written into the SQL text
 */
function quantityOrderBy(sort: QuantitySort, tieBreaker: string): string {
  const parts = sort.map(({ field, descending }) => {
    if (!QUANTITY_SORT_FIELDS.includes(field)) {
      throw new Error(`Unknown sort field: ${field}`);
    }
    return `${field} ${descending ? 'DESC' : 'ASC'}`;
  });
  return [...parts, tieBreaker].join(', ');
}

/**
 * Get the total purchased quantity and the revenue (sum of total_price) of every user
 * @param sort - Order of the rows, ties by name; default quantity ascending
 * @returns One row per user (users without purchases have quantity and revenue 0)
 */
export async function getPurchasedQuantityPerUser(
  sort: QuantitySort = [{ field: 'quantity', descending: false }],
): Promise<{ name: string; quantity: number; revenue: number }[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT u.name, COALESCE(SUM(p.quantity), 0) AS quantity, COALESCE(SUM(p.total_price), 0) AS revenue
      FROM users u
      LEFT JOIN purchases p ON p.user_id = u.id
      GROUP BY u.id, u.name
      ORDER BY ${quantityOrderBy(sort, 'u.name')};
    `;
    const result = await pool.query(query);
    // console.log(`✓ Summed purchased quantities of ${result.rows.length} users`);
    // SUM over integers is a bigint, which pg returns as a string
    // SUM over NUMERIC is NUMERIC, which the type parser in pg-database.ts already returns as a number
    return result.rows.map((row) => ({ name: row.name, quantity: parseInt(row.quantity), revenue: row.revenue }));
  } catch (error) {
    console.error('✗ Error summing purchased quantity per user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get the total purchased quantity and the revenue (sum of total_price) of every product name
 * product_name is not UNIQUE, the quantities and revenues of products sharing a name are added up
 * @param sort - Order of the rows, ties by name; default revenue ascending
 * @returns One row per product name (products without purchases have quantity and revenue 0)
 */
export async function getPurchasedQuantityPerProductName(
  sort: QuantitySort = [{ field: 'revenue', descending: false }],
): Promise<{ product_name: string; quantity: number; revenue: number }[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT pr.product_name, COALESCE(SUM(p.quantity), 0) AS quantity, COALESCE(SUM(p.total_price), 0) AS revenue
      FROM products pr
      LEFT JOIN purchases p ON p.product_id = pr.id
      GROUP BY pr.product_name
      ORDER BY ${quantityOrderBy(sort, 'pr.product_name')};
    `;
    const result = await pool.query(query);
    // console.log(`✓ Summed purchased quantities of ${result.rows.length} product names`);
    // SUM over integers is a bigint, which pg returns as a string
    // SUM over NUMERIC is NUMERIC, which the type parser in pg-database.ts already returns as a number
    return result.rows.map((row) => ({ product_name: row.product_name, quantity: parseInt(row.quantity), revenue: row.revenue }));
  } catch (error) {
    console.error('✗ Error summing purchased quantity per product name:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get the total purchased quantity and the revenue (sum of total_price) of every category present in the purchases table
 * category is the one copied from the product when the purchase was created (purchases_set_category trigger)
 * @param sort - Order of the rows, ties by category; default revenue ascending
 * @returns One row per category with at least one purchase
 */
export async function getPurchasedQuantityPerCategory(
  sort: QuantitySort = [{ field: 'revenue', descending: false }],
): Promise<{ category: string; quantity: number; revenue: number }[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT p.category, SUM(p.quantity) AS quantity, COALESCE(SUM(p.total_price), 0) AS revenue
      FROM purchases p
      GROUP BY p.category
      ORDER BY ${quantityOrderBy(sort, 'p.category')};
    `;
    const result = await pool.query(query);
    // console.log(`✓ Summed purchased quantities of ${result.rows.length} categories`);
    // SUM over integers is a bigint, which pg returns as a string
    // SUM over NUMERIC is NUMERIC, which the type parser in pg-database.ts already returns as a number
    return result.rows.map((row) => ({ category: row.category, quantity: parseInt(row.quantity), revenue: row.revenue }));
  } catch (error) {
    console.error('✗ Error summing purchased quantity per category:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get purchases by category
 * @param category - Category to filter by
 * @returns Array of purchases in the category
 */
export async function getPurchasesByCategory(category: string): Promise<Purchase[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM purchases WHERE category = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [category]);
    // console.log(`✓ Found ${result.rows.length} purchases in category '${category}'`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching purchases by category:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get total count of purchases
 * @returns Total number of purchases
 */
export async function getPurchasesCnt(): Promise<number> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT COUNT(*) as count FROM purchases;';
    const result = await pool.query(query);
    // console.log(`✓ Found ${result.rows[0].count} purchases`);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('✗ Error counting purchases:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Update a purchase (partial update)
 * Only the given fields are set. A purchase keeps the category and the unit price it was bought at:
 * - product_id given: category (trigger purchases_set_category) and total_price come from the product's current
 *   category and price, times the new or kept quantity
 * - only quantity given: total_price = unit price of the purchase (total_price / quantity) * new quantity;
 *   product_id is not set, so the trigger doesn't fire and the category stays
 * @param purchaseId - ID of purchase to update
 * @param updates - Object containing fields to update (user_id, product_id, quantity)
 * @returns Updated purchase object or null if not found
 */
export async function updatePurchase(purchaseId: number, updates: Partial<Purchase>): Promise<Purchase | null> {
  const pool = createDatabasePool();

  try {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramCount = 1;

    if (updates.user_id !== undefined) {
      fields.push(`user_id = $${paramCount++}`);
      values.push(updates.user_id);
    }
    // On the right-hand side of SET, quantity and total_price are the values before the update
    let quantity = 'quantity';
    if (updates.quantity !== undefined) {
      quantity = `$${paramCount++}::integer`;
      values.push(updates.quantity);
      fields.push(`quantity = ${quantity}`);
    }
    if (updates.product_id !== undefined) {
      const productId = `$${paramCount++}::integer`;
      values.push(updates.product_id);
      fields.push(`product_id = ${productId}`);
      fields.push(`total_price = (SELECT price FROM products WHERE id = ${productId}) * ${quantity}`);
    } else if (updates.quantity !== undefined) {
      fields.push(`total_price = total_price / quantity * ${quantity}`);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(purchaseId);

    const query = `
      UPDATE purchases 
      SET ${fields.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING id, user_id, product_id, category, quantity, total_price, created_at;
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      // console.log(`⚠ Purchase with ID ${purchaseId} not found`);
      return null;
    }

    // console.log(`✓ Purchase ${purchaseId} updated successfully`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error updating purchase:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Delete a purchase by ID
 * @param purchaseId - ID of purchase to delete
 * @returns true if deletion was successful
 */
export async function deletePurchase(purchaseId: number): Promise<boolean> {
  const pool = createDatabasePool();

  try {
    const query = 'DELETE FROM purchases WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [purchaseId]);

    if (result.rows.length === 0) {
      // console.log(`⚠ Purchase with ID ${purchaseId} not found`);
      return false;
    }

    // console.log(`✓ Purchase ${purchaseId} deleted successfully`);
    return true;
  } catch (error) {
    console.error('✗ Error deleting purchase:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Delete all purchases (be careful!)
 * @returns Number of purchases deleted
 */
export async function deleteAllPurchases(): Promise<number> {
  const pool = createDatabasePool();

  try {
    const query = 'DELETE FROM purchases;';
    const result = await pool.query(query);
    // console.log(`✓ Deleted ${result.rowCount} purchases`);
    return result.rowCount || 0;
  } catch (error) {
    console.error('✗ Error deleting all purchases:', error);
    throw error;
  } finally {
    await pool.end();
  }
}
