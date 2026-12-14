import { Pool, Client, PoolClient, types } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// NUMERIC columns (products.price, purchases.total_price) are returned as numbers instead of strings
types.setTypeParser(types.builtins.NUMERIC, parseFloat);

/**
 * Database configuration interface
 */
interface DatabaseConfig {
  user: string;
  password: string;
  host: string;
  port: number;
  database: string;
}

/**
 * Get database configuration from environment or use defaults for dev container
 */
function getDatabaseConfig(database?: string): DatabaseConfig {

  const firstChar : string | undefined = process.env.PWD?.charAt(0);
//  console.log("process.env.PWD = ", process.env.PWD);
  let osIndicator = 'localhost';
  if (firstChar) {
    osIndicator = firstChar == '/' ? 'db' : 'localhost';
  }
//  console.log("osIndicator = ",osIndicator);
  return {
    user: process.env.DB_USER || 'postgress',
    password: process.env.DB_PASSWORD || 'postgress',
    host: process.env.DB_HOST || osIndicator,
//    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: database || process.env.DB_NAME || 'playwright_db',
  };
}

/**
 * Stop the PostgreSQL Docker Compose service
 */
export async function stopPostgresDatabase(): Promise<void> {
  try {
    await execFileAsync('docker', [
      'compose',
      '-f',
      '.devcontainer/docker-compose.yml',
      'stop',
      'db',
    ]);
    // console.log('✓ PostgreSQL database stopped successfully');
  } catch (error) {
    console.error('✗ Error stopping PostgreSQL database:', error);
    throw error;
  }
}

/**
 * Create a connection pool for database operations
 */
export function createDatabasePool(database?: string): Pool {
  const config = getDatabaseConfig(database);
  return new Pool(config);
}

export function createSupermarketDatabasePool(): Pool {
  return createDatabasePool('supermarket');
}

export async function ensureSupermarketDatabase(): Promise<void> {
  const pool = createDatabasePool('postgres');

  try {
    const result = await pool.query('SELECT 1 FROM pg_database WHERE datname = $1;', ['supermarket']);
    if (result.rowCount === 0) {
      await pool.query('CREATE DATABASE supermarket;');
    }
  } finally {
    await pool.end();
  }
}

/**
 * Create a users table in the PostgreSQL database
 * Table includes: id, name, email, age, status, created_at, is_active
 */
export async function createUsersTable(): Promise<void> {
  await ensureSupermarketDatabase();
  const pool = createSupermarketDatabasePool();

  try {
    const query = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        age INTEGER,
        status VARCHAR(50) DEFAULT 'active',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await pool.query(query);
    // Email addresses are unique regardless of case, users_email_key only compares them case-sensitively
    await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (LOWER(email));');
    // console.log('✓ Users table created successfully');
  } catch (error) {
    console.error('✗ Error creating users table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Create a products table in the PostgreSQL database
 * Table includes: id, product_name, sku, price, quantity, category
 */
export async function createProductsTable(): Promise<void> {
  await ensureSupermarketDatabase();
  const pool = createSupermarketDatabasePool();

  try {
    const query = `
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        product_name VARCHAR(255) NOT NULL,
        sku VARCHAR(100) UNIQUE NOT NULL,
        price NUMERIC(10,2) NOT NULL,
        quantity INTEGER DEFAULT 0,
        category VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Tables created while price was INTEGER cents are migrated to NUMERIC with 2 decimal places
      DO $$
      BEGIN
        IF (SELECT data_type FROM information_schema.columns
            WHERE table_schema = current_schema() AND table_name = 'products' AND column_name = 'price') = 'integer' THEN
          ALTER TABLE products ALTER COLUMN price TYPE NUMERIC(10,2) USING price / 100.0;
        END IF;
      END $$;
    `;

    await pool.query(query);
    // Skus are unique regardless of case, products_sku_key only compares them case-sensitively
    await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS products_sku_lower_key ON products (LOWER(sku));');
    // console.log('✓ Products table created successfully');
  } catch (error) {
    console.error('✗ Error creating products table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Create a purchases table in the PostgreSQL database
 * Table includes: id, user_id, product_id, category, quantity, total_price, created_at
 * category is copied from the referenced product by the purchases_set_category trigger
 */
export async function createPurchasesTable(): Promise<void> {
  await ensureSupermarketDatabase();
  const pool = createSupermarketDatabasePool();

  try {
    const query = `
      CREATE TABLE IF NOT EXISTS purchases (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        category VARCHAR NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      -- Tables created while total_price was INTEGER cents are migrated to NUMERIC with 2 decimal places
      DO $$
      BEGIN
        IF (SELECT data_type FROM information_schema.columns
            WHERE table_schema = current_schema() AND table_name = 'purchases' AND column_name = 'total_price') = 'integer' THEN
          ALTER TABLE purchases ALTER COLUMN total_price TYPE NUMERIC(12,2) USING total_price / 100.0;
        END IF;
      END $$;

      CREATE OR REPLACE FUNCTION set_purchase_category() RETURNS trigger
      LANGUAGE plpgsql AS $$
      BEGIN
        SELECT category INTO NEW.category FROM products WHERE id = NEW.product_id;
        IF NOT FOUND THEN
          RAISE foreign_key_violation USING
            MESSAGE = format('Product with id %s does not exist', NEW.product_id),
            CONSTRAINT = 'purchases_product_id_fkey';
        END IF;
        RETURN NEW;
      END;
      $$;

      CREATE OR REPLACE TRIGGER purchases_set_category
        BEFORE INSERT OR UPDATE OF product_id ON purchases
        FOR EACH ROW EXECUTE FUNCTION set_purchase_category();
    `;

    await pool.query(query);
    // console.log('✓ Purchases table created successfully');
  } catch (error) {
    console.error('✗ Error creating purchases table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Create a test_data table for generic testing
 * Table includes: id, test_name, test_value, test_number, description, status
 */
export async function createTestDataTable(): Promise<void> {
  const pool = createDatabasePool();

  try {
    const query = `
      CREATE TABLE IF NOT EXISTS test_data (
        id SERIAL PRIMARY KEY,
        test_name VARCHAR(255) NOT NULL,
        test_value TEXT,
        test_number INTEGER,
        description VARCHAR(500),
        status VARCHAR(50) DEFAULT 'pending',
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await pool.query(query);
    // console.log('✓ Test data table created successfully');
  } catch (error) {
    console.error('✗ Error creating test_data table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function createLocatorsTable(): Promise<void> {
  const pool = createDatabasePool();

  try {
    const query = `
      CREATE TABLE IF NOT EXISTS locators (
        id SERIAL PRIMARY KEY,
        page VARCHAR(255) NOT NULL,
        page_variable VARCHAR(255) NOT NULL,
        page_locator VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await pool.query(query);
    // console.log('✓ Locators table created successfully');
  } catch (error) {
    console.error('✗ Error creating locators table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function createGherkinStepsTable(): Promise<void> {
  const pool = createDatabasePool();

  try {
    const query = `
      CREATE TABLE IF NOT EXISTS gherkin_steps (
        id SERIAL PRIMARY KEY,
        feature_file VARCHAR(255) NOT NULL,
        section VARCHAR(20) NOT NULL,
        steptype VARCHAR(10) NOT NULL,
        step VARCHAR(500) NOT NULL,       
        stephash VARCHAR(64) NOT NULL UNIQUE,
        params VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await pool.query(query);
    // console.log('✓ gherkin_steps table created successfully');
  } catch (error) {
    console.error('✗ Error creating gherkin_steps table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * List public tables from every connectable, non-template database.
 */
export async function listTables(): Promise<string[]> {
  const pool = createDatabasePool('postgres');

  try {
    const databases = await pool.query<{ datname: string }>(`
      SELECT datname
      FROM pg_database
      WHERE datallowconn = true
        AND datistemplate = false
      ORDER BY datname;
    `);
    const tables: string[] = [];

    for (const { datname } of databases.rows) {
      const databasePool = createDatabasePool(datname);
      try {
        const result = await databasePool.query<{ table_name: string }>(`
          SELECT table_name
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_type = 'BASE TABLE'
          ORDER BY table_name;
        `);
        tables.push(...result.rows.map(({ table_name }) => `${datname}.${table_name}`));
      } finally {
        await databasePool.end();
      }
    }

    // console.log('Available tables:', tables);
    return tables;
  } catch (error) {
    console.error('✗ Error listing tables:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Tables living in the supermarket DB, all others are in the default DB
const supermarketTables = ['users', 'products', 'purchases'];

/**
 * Drop a single table from the database
 * @param tableName - Name of the table to drop
 */
export async function dropTable(tableName: string): Promise<void> {
  const pool = ['users', 'products', 'purchases'].includes(tableName)
    ? createSupermarketDatabasePool()
    : createDatabasePool();

  try {
    const query = `DROP TABLE IF EXISTS ${tableName} CASCADE;`;
    await pool.query(query);
    // console.log(`✓ Table '${tableName}' dropped successfully`);
  } catch (error) {
    console.error(`✗ Error dropping table '${tableName}':`, error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Drop all managed tables from their respective databases
 * @returns Object with count of dropped tables
 */
export async function dropAllTables(): Promise<{ droppedCount: number; tables: string[] }> {
  const tables = ['purchases', 'users', 'products', 'test_data', 'locators', 'gherkin_steps'];
  const droppedTables: string[] = [];

  try {
    for (const tableName of tables) {
      const pool = ['users', 'products', 'purchases'].includes(tableName)
        ? createSupermarketDatabasePool()
        : createDatabasePool();
      try {
        const query = `DROP TABLE IF EXISTS ${tableName} CASCADE;`;
        await pool.query(query);
        droppedTables.push(tableName);
        // console.log(`✓ Table '${tableName}' dropped`);
      } catch (error) {
        console.error(`⚠ Error dropping table '${tableName}':`, error);
      } finally {
        await pool.end();
      }
    }

    // console.log(
      // `✓ Dropped ${droppedTables.length}/${tables.length} tables: ${droppedTables.join(', ')}`,
    // );
    return {
      droppedCount: droppedTables.length,
      tables: droppedTables,
    };
  } catch (error) {
    console.error('✗ Error dropping tables:', error);
    throw error;
  }
}

/**
 * Drop specific tables by name
 * @param tableNames - Array of table names to drop
 * @returns Object with count of dropped tables
 */
export async function dropSpecificTables(tableNames: string[]): Promise<{
  droppedCount: number;
  tables: string[];
  failed: string[];
}> {
  const droppedTables: string[] = [];
  const failedTables: string[] = [];

  try {
    for (const tableName of tableNames) {
      const pool = ['users', 'products', 'purchases'].includes(tableName)
        ? createSupermarketDatabasePool()
        : createDatabasePool();
      try {
        const query = `DROP TABLE IF EXISTS ${tableName} CASCADE;`;
        await pool.query(query);
        droppedTables.push(tableName);
        // console.log(`✓ Table '${tableName}' dropped`);
      } catch (error) {
        failedTables.push(tableName);
        console.error(`✗ Error dropping table '${tableName}':`, error);
      } finally {
        await pool.end();
      }
    }

    // console.log(
      // `✓ Dropped ${droppedTables.length}/${tableNames.length} tables: ${droppedTables.join(', ')}`,
    // );

    if (failedTables.length > 0) {
      console.warn(`⚠ Failed to drop ${failedTables.length} tables: ${failedTables.join(', ')}`);
    }

    return {
      droppedCount: droppedTables.length,
      tables: droppedTables,
      failed: failedTables,
    };
  } catch (error) {
    console.error('✗ Error dropping specific tables:', error);
    throw error;
  }
}

/**
 * Drop only the users table
 */
export async function dropUsersTable(): Promise<void> {
  const pool = createSupermarketDatabasePool();

  try {
    const query = `DROP TABLE IF EXISTS users CASCADE;`;
    await pool.query(query);
    // console.log('✓ Users table dropped successfully');
  } catch (error) {
    console.error('✗ Error dropping users table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Drop only the purchases table
 */
export async function dropPurchasesTable(): Promise<void> {
  const pool = createSupermarketDatabasePool();

  try {
    const query = `DROP TABLE IF EXISTS purchases CASCADE;`;
    await pool.query(query);
    // console.log('✓ Purchases table dropped successfully');
  } catch (error) {
    console.error('✗ Error dropping purchases table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Drop only the products table
 */
export async function dropProductsTable(): Promise<void> {
  const pool = createSupermarketDatabasePool();

  try {
    const query = `DROP TABLE IF EXISTS products CASCADE;`;
    await pool.query(query);
    // console.log('✓ Products table dropped successfully');
  } catch (error) {
    console.error('✗ Error dropping products table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Drop only the test_data table
 */
export async function dropTestDataTable(): Promise<void> {
  const pool = createDatabasePool();

  try {
    const query = `DROP TABLE IF EXISTS test_data CASCADE;`;
    await pool.query(query);
    // console.log('✓ Test data table dropped successfully');
  } catch (error) {
    console.error('✗ Error dropping test_data table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function dropLocatorsTable(): Promise<void> {
  const pool = createDatabasePool();

  try {
    const query = `DROP TABLE IF EXISTS locators CASCADE;`;
    await pool.query(query);
    // console.log('✓ locators table dropped successfully');
  } catch (error) {
    console.error('✗ Error dropping locators table:', error);
    throw error;
  } finally {
    await pool.end();
  }
}
export async function dropGherkinStepsTable(): Promise<void> {
  const pool = createDatabasePool();
  try {
    const query = `DROP TABLE IF EXISTS gherkin_steps CASCADE;`;
    await pool.query(query);
    // console.log('✓ gherkin_steps table dropped successfully');
  } catch (error) {
    console.error('✗ Error dropping gherkin_steps table:', error);
    throw error;
  } finally {
    await pool.end();
  } 
}

/**
 * Test the database connection
 */
export async function testDatabaseConnection(): Promise<boolean> {
  const pool = createDatabasePool();

  try {
    const result = await pool.query('SELECT NOW();');
    // console.log('✓ Database connection successful. Server time:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('✗ Database connection failed:', error);
    return false;
  } finally {
    await pool.end();
  }
}
