import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreatePurchaseDto } from './create-purchase.dto';
import { UpdatePurchaseDto } from './update-purchase.dto';

const validPurchase = { user_id: 1, product_id: 2, quantity: 3 };

function messages(type: typeof CreatePurchaseDto | typeof UpdatePurchaseDto, body: Record<string, unknown>): string[] {
  return validateSync(plainToInstance(type, body)).flatMap((error) => Object.values(error.constraints ?? {}));
}

describe.each([
  ['CreatePurchaseDto', CreatePurchaseDto, validPurchase],
  ['UpdatePurchaseDto', UpdatePurchaseDto, {}],
])('%s', (_name, type, base) => {
  it('accepts the largest INTEGER', () => {
    expect(messages(type, { ...validPurchase, user_id: 2147483647, product_id: 2147483647, quantity: 2147483647 })).toEqual([]);
  });

  it.each(['user_id', 'product_id', 'quantity'])('rejects %s beyond the INTEGER range', (field) => {
    expect(messages(type, { ...base, [field]: 2147483648 })).toContain(`${field} must not be greater than 2147483647`);
  });
});

describe('UpdatePurchaseDto', () => {
  it('accepts a single field', () => {
    expect(messages(UpdatePurchaseDto, { quantity: 2 })).toEqual([]);
  });

  it.each(['user_id', 'product_id', 'quantity'])('rejects null %s with a validation message', (field) => {
    expect(messages(UpdatePurchaseDto, { [field]: null })).toContain(`${field} must be an integer number`);
  });
});
