import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CustomLogger } from '../../utils/logging/custom.logger';
import { getProductIdsByName } from '../../utils/db/base/crud-products';

// No database in unit tests: only the id lookup is replaced, the other functions stay real
jest.mock('../../utils/db/base/crud-products', () => ({
  ...jest.requireActual('../../utils/db/base/crud-products'),
  getProductIdsByName: jest.fn(),
}));
const mockedGetProductIdsByName = getProductIdsByName as jest.MockedFunction<typeof getProductIdsByName>;

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductsService, CustomLogger],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getProductIdByName', () => {
    it('returns the id of the only match', async () => {
      mockedGetProductIdsByName.mockResolvedValue([7]);
      await expect(service.getProductIdByName('Name')).resolves.toBe(7);
      expect(mockedGetProductIdsByName).toHaveBeenCalledWith('Name');
    });

    it('throws 404 without a match', async () => {
      mockedGetProductIdsByName.mockResolvedValue([]);
      await expect(service.getProductIdByName('Name')).rejects.toThrow(NotFoundException);
    });

    it('throws 409 for several matches', async () => {
      mockedGetProductIdsByName.mockResolvedValue([7, 9]);
      await expect(service.getProductIdByName('Name')).rejects.toThrow(ConflictException);
      await expect(service.getProductIdByName('Name')).rejects.toThrow('Product name Name is not unique (ids: 7, 9)');
    });
  });

  // Ids beyond the INTEGER range are answered without the database, so the real crud functions are never reached
  describe.each([2147483648, -2147483649])('id %p beyond the INTEGER range', (id) => {
    const message = `Product with id ${id} not found`;

    it('is unknown to getProductById', async () => {
      await expect(service.getProductById(id)).rejects.toThrow(new NotFoundException(message));
    });

    it('is unknown to updateProductById', async () => {
      await expect(service.updateProductById(id, { price: 1 })).rejects.toThrow(new NotFoundException(message));
    });

    it('is unknown to deleteProductById', async () => {
      await expect(service.deleteProductById(id)).rejects.toThrow(new NotFoundException(message));
    });
  });
});
