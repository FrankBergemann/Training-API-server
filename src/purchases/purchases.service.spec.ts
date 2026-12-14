import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { CustomLogger } from '../../utils/logging/custom.logger';
import { createPurchase, updatePurchase } from '../../utils/db/base/crud-purchases';

// No database in unit tests: only the writes are replaced, the other functions stay real (and are never reached)
jest.mock('../../utils/db/base/crud-purchases', () => ({
  ...jest.requireActual('../../utils/db/base/crud-purchases'),
  createPurchase: jest.fn(),
  updatePurchase: jest.fn(),
}));
const mockedCreatePurchase = createPurchase as jest.MockedFunction<typeof createPurchase>;
const mockedUpdatePurchase = updatePurchase as jest.MockedFunction<typeof updatePurchase>;

// Fake of the error object thrown by pg
function pgError(fields: { code: string; message: string; column?: string }): Error {
  return Object.assign(new Error(fields.message), fields);
}

const categoryNotNull = pgError({
  code: '23502',
  message: 'null value in column "category" of relation "purchases" violates not-null constraint',
  column: 'category',
});
const numericOverflow = pgError({ code: '22003', message: 'numeric field overflow' });

describe('PurchasesService', () => {
  let service: PurchasesService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [PurchasesService, CustomLogger],
    }).compile();

    service = module.get<PurchasesService>(PurchasesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Ids beyond the INTEGER range are answered without the database
  describe.each([2147483648, -2147483649])('id %p beyond the INTEGER range', (id) => {
    const message = `Purchase with id ${id} not found`;

    it('is unknown to getPurchaseById, updatePurchaseById and deletePurchaseById', async () => {
      await expect(service.getPurchaseById(id)).rejects.toThrow(new NotFoundException(message));
      await expect(service.updatePurchaseById(id, { quantity: 1 })).rejects.toThrow(new NotFoundException(message));
      await expect(service.deletePurchaseById(id)).rejects.toThrow(new NotFoundException(message));
      expect(mockedUpdatePurchase).not.toHaveBeenCalled();
    });

    it('has no purchases and no purchased quantity as user or product', async () => {
      await expect(service.getPurchasesByUserId(id)).resolves.toEqual([]);
      await expect(service.getPurchasesByProductId(id)).resolves.toEqual([]);
      await expect(service.getPurchasedQuantityByUserId(id)).resolves.toBe(0);
      await expect(service.getPurchasedQuantityByProductId(id)).resolves.toBe(0);
    });
  });

  describe('errors of the database writes', () => {
    it('reports a product without category on create', async () => {
      mockedCreatePurchase.mockRejectedValue(categoryNotNull);
      const result = service.createDBPurchase({ user_id: 1, product_id: 7, quantity: 1 });
      await expect(result).rejects.toThrow(new BadRequestException('Product with id 7 has no category'));
    });

    it('reports a product without category on update', async () => {
      mockedUpdatePurchase.mockRejectedValue(categoryNotNull);
      const result = service.updatePurchaseById(1, { product_id: 7 });
      await expect(result).rejects.toThrow(new BadRequestException('Product with id 7 has no category'));
    });

    it.each([
      ['create', (s: PurchasesService) => s.createDBPurchase({ user_id: 1, product_id: 7, quantity: 101 })],
      ['update', (s: PurchasesService) => s.updatePurchaseById(1, { quantity: 101 })],
    ])('reports a total_price beyond NUMERIC(12,2) on %s without the raw message', async (_operation, call) => {
      mockedCreatePurchase.mockRejectedValue(numericOverflow);
      mockedUpdatePurchase.mockRejectedValue(numericOverflow);
      await expect(call(service)).rejects.toThrow(
        new BadRequestException('total_price (price * quantity) must not be greater than 9999999999.99'),
      );
    });
  });
});
