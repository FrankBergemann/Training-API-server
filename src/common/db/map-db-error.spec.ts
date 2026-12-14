import { BadRequestException, ConflictException } from '@nestjs/common';
import { mapDbError } from './map-db-error';

// Fake of the error object thrown by pg
function pgError(fields: { code: string; message: string; constraint?: string; detail?: string }): Error {
  return Object.assign(new Error(fields.message), fields);
}

function uniqueViolation(constraint: string, column: string, value: string): Error {
  return pgError({
    code: '23505',
    message: `duplicate key value violates unique constraint "${constraint}"`,
    constraint,
    detail: `Key (${column})=(${value}) already exists.`,
  });
}

describe('mapDbError', () => {
  it('returns the result of a successful db call', async () => {
    await expect(mapDbError(() => Promise.resolve(42))).resolves.toBe(42);
  });

  it.each([
    ['users_name_key', 'name', 'John', 'User with name John already exists'],
    ['users_email_key', 'email', 'john@example.com', 'User with email john@example.com already exists'],
    ['users_email_lower_key', 'lower((email)::text)', 'john@example.com', 'User with email john@example.com already exists (ignoring case)'],
    ['products_sku_key', 'sku', 'FRU-BAN-001', 'Product with sku FRU-BAN-001 already exists'],
  ])('maps a violation of %s to 409', async (constraint, column, value, expectedMessage) => {
    const result = mapDbError(() => Promise.reject(uniqueViolation(constraint, column, value)));
    await expect(result).rejects.toBeInstanceOf(ConflictException);
    await expect(result).rejects.toThrow(expectedMessage);
  });

  it('maps a violation of an unknown unique constraint to 409 with the pg detail', async () => {
    const result = mapDbError(() => Promise.reject(uniqueViolation('other_key', 'other', 'x')));
    await expect(result).rejects.toBeInstanceOf(ConflictException);
    await expect(result).rejects.toThrow('Key (other)=(x) already exists.');
  });

  it('maps a foreign key violation to 400 with the pg message', async () => {
    const message = 'insert or update on table "purchases" violates foreign key constraint "purchases_product_id_fkey"';
    const result = mapDbError(() => Promise.reject(pgError({ code: '23503', message })));
    await expect(result).rejects.toBeInstanceOf(BadRequestException);
    await expect(result).rejects.toThrow(message);
  });

  it.each([
    ['22001', 'value too long for type character varying(255)'],
    ['22003', 'value "2147483648" is out of range for type integer'],
  ])('maps the data error %s to 400 with the pg message', async (code, message) => {
    const result = mapDbError(() => Promise.reject(pgError({ code, message })));
    await expect(result).rejects.toBeInstanceOf(BadRequestException);
    await expect(result).rejects.toThrow(message);
  });

  it('rethrows a non-pg error unchanged', async () => {
    const error = new Error('connection lost');
    await expect(mapDbError(() => Promise.reject(error))).rejects.toBe(error);
  });
});
