import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateProductDto } from './create-product.dto';
import { UpdateProductDto } from './update-product.dto';

const validProduct = { product_name: 'Banana', sku: 'FRU-BAN-001', price: 1.99 };

function messages(type: typeof CreateProductDto | typeof UpdateProductDto, body: Record<string, unknown>): string[] {
  return validateSync(plainToInstance(type, body)).flatMap((error) => Object.values(error.constraints ?? {}));
}

describe('CreateProductDto', () => {
  it('accepts a valid product, with and without quantity and category', () => {
    expect(messages(CreateProductDto, validProduct)).toEqual([]);
    expect(messages(CreateProductDto, { ...validProduct, quantity: 2147483647, category: '' })).toEqual([]);
    expect(messages(CreateProductDto, { ...validProduct, category: null })).toEqual([]);
  });

  it.each([
    [{ product_name: 'x'.repeat(256) }, 'product_name must be shorter than or equal to 255 characters'],
    [{ sku: 'x'.repeat(101) }, 'sku must be shorter than or equal to 100 characters'],
    [{ category: 'x'.repeat(101) }, 'category must be shorter than or equal to 100 characters'],
    [{ quantity: 2147483648 }, 'quantity must not be greater than 2147483647'],
    [{ quantity: null }, 'quantity must be an integer number'],
    [{ product_name: '   ' }, 'product_name must not be blank'],
    [{ sku: ' \t ' }, 'sku must not be blank'],
  ])('rejects %j', (fields, message) => {
    expect(messages(CreateProductDto, { ...validProduct, ...fields })).toContain(message);
  });
});

describe('UpdateProductDto', () => {
  it('accepts a single field, and null for category', () => {
    expect(messages(UpdateProductDto, { price: 2 })).toEqual([]);
    expect(messages(UpdateProductDto, { category: null })).toEqual([]);
  });

  it.each([
    ['product_name', 'product_name must be a string'],
    ['sku', 'sku must be a string'],
    ['price', 'price must be a number with at most 2 decimal places'],
    ['quantity', 'quantity must be an integer number'],
  ])('rejects null %s', (field, message) => {
    expect(messages(UpdateProductDto, { [field]: null })).toContain(message);
  });

  it.each([
    [{ product_name: 'x'.repeat(256) }, 'product_name must be shorter than or equal to 255 characters'],
    [{ quantity: 2147483648 }, 'quantity must not be greater than 2147483647'],
    [{ sku: '   ' }, 'sku must not be blank'],
  ])('rejects %j', (fields, message) => {
    expect(messages(UpdateProductDto, fields)).toContain(message);
  });
});
