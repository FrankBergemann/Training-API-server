import { Pool } from 'pg';
import { createSupermarketDatabasePool as createDatabasePool } from './pg-database';
import { CreateUserDto } from '../../../src/users/dto/create-user.dto';
import { UpdateUserDto } from '../../../src/users/dto/update-user.dto';
//import { logger } from '../../logging/custom.logger';

/**
 * User type for database operations
 */
export interface User {
  id?: number;
  name: string;
  email: string;
  age?: number;
  status?: string;
  is_active?: boolean;
  created_at?: Date;
}

/**
 * ============================================================
 * USERS TABLE CRUD OPERATIONS
 * ============================================================
 */

/**
 * Create a new user in the users table
 * @param user - User object with required fields (name, email)
 * @returns Created user with generated id and created_at timestamp
 */
export async function createUser(user: User): Promise<User> {
  const pool = createDatabasePool();

  try {
    // console.log('crud-users.ts: Creating user:', user);
//    logger.log('Creating user:', user);

    const query = `
      INSERT INTO users (name, email, age, status, is_active)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, email, age, status, is_active, created_at;
    `;

    const values = [
      user.name,
      user.email,
      user.age || null,
      user.status || 'active',
      user.is_active !== undefined ? user.is_active : true,
    ];
    // console.log('crud-users.ts: values:', values);
    const result = await pool.query(query, values);
    // console.log(`✓ User created: ${user.email} (ID: ${result.rows[0].id})`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error creating user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get a user by ID
 * @param userId - User ID to retrieve
 * @returns User object or null if not found
 */
export async function getUserById(userId: number): Promise<User | null> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM users WHERE id = $1;';
    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      // console.log(`⚠ User with ID ${userId} not found`);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('✗ Error fetching user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function getUserByName(name: string): Promise<User | null> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM users WHERE name = $1;';
    const result = await pool.query(query, [name]);

    if (result.rows.length === 0) {
      // console.log(`⚠ User with ID ${name} not found`);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('✗ Error fetching user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}


/**
 * Get the ids of all users with the given name
 * @param name - User name
 * @returns Matching ids, empty if there is none (users.name is UNIQUE, so at most one)
 */
export async function getUserIdsByName(name: string): Promise<number[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT id FROM users WHERE name = $1 ORDER BY id;';
    const result = await pool.query(query, [name]);
    return result.rows.map((row) => row.id);
  } catch (error) {
    console.error('✗ Error fetching user ids by name:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get a user by email
 * @param email - Email to search for
 * @returns User object or null if not found
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM users WHERE email = $1;';
    const result = await pool.query(query, [email]);

    if (result.rows.length === 0) {
      // console.log(`⚠ User with email ${email} not found`);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('✗ Error fetching user by email:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get all users with optional filtering
 * @param limit - Maximum number of users to return (default: 100)
 * @param offset - Number of records to skip (default: 0)
 * @returns Array of users
 */
export async function getAllUsers(limit: number = 100, offset: number = 0): Promise<User[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT * FROM users 
      ORDER BY created_at DESC 
      LIMIT $1 OFFSET $2;
    `;

    const result = await pool.query(query, [limit, offset]);
    // console.log(`✓ Retrieved ${result.rows.length} users`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching all users:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function getAllUserNames(limit: number = 100, offset: number = 0): Promise<User[]> {
  const pool = createDatabasePool();

  try {
    const query = `
      SELECT NAME FROM users 
      ORDER BY created_at DESC 
      LIMIT $1 OFFSET $2;
    `;

    const result = await pool.query(query, [limit, offset]);
    // console.log(`✓ Retrieved ${result.rows.length} user names`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching all users:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get users by status
 * @param status - Status to filter by (e.g., 'active', 'inactive')
 * @returns Array of users with matching status
 */
export async function getUsersByStatus(status: string): Promise<User[]> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT * FROM users WHERE status = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [status]);
    // console.log(`✓ Found ${result.rows.length} users with status '${status}'`);
    return result.rows;
  } catch (error) {
    console.error('✗ Error fetching users by status:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Get total count of users
 * @returns Total number of users
 */
export async function getUsersCnt(): Promise<number> {
  const pool = createDatabasePool();

  try {
    const query = 'SELECT COUNT(*) as count FROM users;';
    const result = await pool.query(query);
    // console.log(`✓ Found ${result.rows[0].count} users'`);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('✗ Error fetching users by status:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Update a user (partial update)
 * @param userId - ID of user to update
 * @param updates - Object containing fields to update
 * @returns Updated user object
 */
export async function updateUser(userId: number, updates: UpdateUserDto): Promise<User> {
  const pool = createDatabasePool();

  try {
    // Build dynamic query based on provided updates
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramCount = 1;

    if (updates.name !== undefined) {
      fields.push(`name = $${paramCount++}`);
      values.push(updates.name);
    }
    if (updates.email !== undefined) {
      fields.push(`email = $${paramCount++}`);
      values.push(updates.email);
    }
    if (updates.age !== undefined) {
      fields.push(`age = $${paramCount++}`);
      values.push(updates.age);
    }
    if (updates.status !== undefined) {
      fields.push(`status = $${paramCount++}`);
      values.push(updates.status);
    }
    if (updates.is_active !== undefined) {
      fields.push(`is_active = $${paramCount++}`);
      values.push(updates.is_active);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(userId);

    const query = `
      UPDATE users 
      SET ${fields.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING id, name, email, age, status, is_active, created_at;
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }

    // console.log(`✓ User ${userId} updated successfully`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error updating user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function updateUserByName(name: string, updates: UpdateUserDto): Promise<User> {
  const pool = createDatabasePool();

  try {
    // Build dynamic query based on provided updates
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramCount = 1;
/*
    if (updates.name !== undefined) {
      fields.push(`name = $${paramCount++}`);
      values.push(updates.name);
    }
*/
    if (updates.email !== undefined) {
      fields.push(`email = $${paramCount++}`);
      values.push(updates.email);
    }
    if (updates.age !== undefined) {
      fields.push(`age = $${paramCount++}`);
      values.push(updates.age);
    }
    if (updates.status !== undefined) {
      fields.push(`status = $${paramCount++}`);
      values.push(updates.status);
    }
    if (updates.is_active !== undefined) {
      fields.push(`is_active = $${paramCount++}`);
      values.push(updates.is_active);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(name);

    const query = `
      UPDATE users 
      SET ${fields.join(', ')} 
      WHERE name = $${paramCount}
      RETURNING id, name, email, age, status, is_active, created_at;
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      throw new Error(`User with name ${name} not found`);
    }

    // console.log(`✓ User ${name} updated successfully`);
    return result.rows[0];
  } catch (error) {
    console.error('✗ Error updating user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}


/**
 * Delete a user by ID
 * @param userId - ID of user to delete
 * @returns true if deletion was successful
 */
export async function deleteUser(userId: number): Promise<boolean> {
  const pool = createDatabasePool();

  try {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      // console.log(`⚠ User with ID ${userId} not found`);
      return false;
    }

    // console.log(`✓ User ${userId} deleted successfully`);
    return true;
  } catch (error) {
    console.error('✗ Error deleting user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

export async function deleteUserByName(name: string): Promise<boolean> {
  const pool = createDatabasePool();
  try {
    const query = 'DELETE FROM users WHERE name = $1 RETURNING name;';
    const result = await pool.query(query, [name]);

    if (result.rows.length === 0) {
      // console.log(`⚠ User with name ${name} not found`);
      return false;
    } 
    // console.log(`✓ User ${name} deleted successfully`);
    return true;
  } catch (error) {
    console.error('✗ Error deleting user:', error);
    throw error;
  } finally {
    await pool.end();
  } 
}

/**
 * Delete all users (be careful!)
 * @returns Number of users deleted
 */
export async function deleteAllUsers(): Promise<number> {
  const pool = createDatabasePool();

  try {
    const query = 'DELETE FROM users;';
    const result = await pool.query(query);
    // console.log(`✓ Deleted ${result.rowCount} users`);
    return result.rowCount || 0;
  } catch (error) {
    console.error('✗ Error deleting all users:', error);
    throw error;
  } finally {
    await pool.end();
  }
}
