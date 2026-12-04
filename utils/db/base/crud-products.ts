import { Pool } from 'pg';
import { createSupermarketDatabasePool as createDatabasePool } from './pg-database';

/**
 * Product type for database operations
 */
export interface Product {
  id?: number;
  product_name: string;
  sku: string;
  price: number;
  quantity?: number;
  category?: string;
  created_at?: Date;
}

/**
 * ============================================================
 * PRODUCTS TABLE CRUD OPERATIONS
 * ============================================================
 */

/**
 * Create a new product
 * @param product - Product object with required fields (product_name, sku, price)
 * @returns Created product with generated id and created_at timestamp
 */
export async function createProduct(product: Product): Promise<Product> {
  const pool = createDatabasePool();

  try {
    const query = `
      INSERT INTO products (product_name, sku, price, quantity, category)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, product_name, sku, price, quantity, category, created_at;
    `;

    const values = [
      product.product_name,
      product.sku,
      product.price,
      product.quantity || 0,
      product.category || null,
    ];

    const result = await pool.query(query, values);
    // console.log(`✓ Product created: ${product.product_name} (ID: ${result.rows[0].id})`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error creating product:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get a product by ID
 * @param productId - Product ID to retrieve
 * @returns Product object or null if not found
 */
export async function getProductById(productId: number): Promise<Product | null> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM products WHERE id = $1;';
    const result = await pool.query(query, [productId]);

    if (result.rows.length === 0) {
      // console.log(`⚠ Product with ID ${productId} not found`);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('✗ Error fetching product:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get a product by SKU
 * @param sku - SKU to search for
 * @returns Product object or null if not found
 */
export async function getProductBySku(sku: string): Promise<Product | null> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM products WHERE sku = $1;';
    const result = await pool.query(query, [sku]);

    if (result.rows.length === 0) {
      // console.log(`⚠ Product with SKU ${sku} not found`);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('✗ Error fetching product by SKU:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get all products with optional filtering
 * @param limit - Maximum number of products to return
 * @param offset - Number of records to skip
 * @returns Array of products
 */
export async function getAllProducts(limit: number = 100, offset: number = 0): Promise<Product[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT * FROM products 
      ORDER BY created_at DESC 
      LIMIT $1 OFFSET $2;
    `;

    const result = await pool.query(query, [limit, offset]);
    // console.log(`✓ Retrieved ${result.rows.length} products`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching all products:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get id and name of the most recent products
 * @param category - Only products of this category (exact match), all products if undefined
 */
export async function getAllProductNames(limit: number = 100, offset: number = 0, category?: string): Promise<Pick<Product, 'id' | 'product_name'>[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT id, product_name FROM products
      WHERE $3::text IS NULL OR category = $3
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2;
    `;

    const result = await pool.query(query, [limit, offset, category ?? null]);
    // console.log(`✓ Retrieved ${result.rows.length} product names` + (category === undefined ? '' : ` in category '${category}'`));
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching all product names:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get the ids of all products with the given name
 * @param productName - Product name
 * @returns Matching ids, empty if there is none (product_name is not UNIQUE, so there may be several)
 */
export async function getProductIdsByName(productName: string): Promise<number[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT id FROM products WHERE product_name = $1 ORDER BY id;';
    const result = await pool.query(query, [productName]);
    return result.rows.map((row) => row.id);
  } catch (error) {
    console.error('✗ Error fetching product ids by name:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get total count of products
 * @returns Total number of products
 */
export async function getProductsCnt(): Promise<number> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT COUNT(*) as count FROM products;';
    const result = await pool.query(query);
    // console.log(`✓ Found ${result.rows[0].count} products`);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('✗ Error counting products:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get products by category
 * @param category - Category to filter by
 * @returns Array of products in the category
 */
export async function getProductsByCategory(category: string): Promise<Product[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM products WHERE category = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [category]);
    // console.log(`✓ Found ${result.rows.length} products in category '${category}'`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching products by category:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Update a product (partial update)
 * @param productId - ID of product to update
 * @param updates - Object containing fields to update
 * @returns Updated product object
 */
export async function updateProduct(productId: number, updates: Partial<Product>): Promise<Product> {
  const pool = createDatabasePool();

  try {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramCount = 1;

    if (updates.product_name !== undefined) {
      fields.push(`product_name = $${paramCount++}`);
      values.push(updates.product_name);
    }
    if (updates.sku !== undefined) {
      fields.push(`sku = $${paramCount++}`);
      values.push(updates.sku);
    }
    if (updates.price !== undefined) {
      fields.push(`price = $${paramCount++}`);
      values.push(updates.price);
    }
    if (updates.quantity !== undefined) {
      fields.push(`quantity = $${paramCount++}`);
      values.push(updates.quantity);
    }
    if (updates.category !== undefined) {
      fields.push(`category = $${paramCount++}`);
      values.push(updates.category);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(productId);

    const query = `
      UPDATE products 
      SET ${fields.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING id, product_name, sku, price, quantity, category, created_at;
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      throw new Error(`Product with ID ${productId} not found`);
    }

    // console.log(`✓ Product ${productId} updated successfully`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error updating product:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Delete a product by ID
 * @param productId - ID of product to delete
 * @returns true if deletion was successful
 */
export async function deleteProduct(productId: number): Promise<boolean> {
  const pool = createDatabasePool();

  try {
    const query = 'DELETE FROM products WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [productId]);

    if (result.rows.length === 0) {
      // console.log(`⚠ Product with ID ${productId} not found`);
      return false;
    }

    // console.log(`✓ Product ${productId} deleted successfully`);
    return true;
  } catch (error) {
    console.error('✗ Error deleting product:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Delete all products (be careful!)
 * @returns Number of products deleted
 */
export async function deleteAllProducts(): Promise<number> {
  const pool = createDatabasePool();

  try {
    const query = 'DELETE FROM products;';
    const result = await pool.query(query);
    // console.log(`✓ Deleted ${result.rowCount} products`);
    return result.rowCount || 0;
  } catch (error) {
    console.error('✗ Error deleting all products:', error);
    throw error;
  } finally {
    await pool.end();
  }
}
