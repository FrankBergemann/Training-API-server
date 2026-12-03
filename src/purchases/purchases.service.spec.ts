import { Test, TestingModule } from '@nestjs/testing';
import { PurchasesService } from './purchases.service';
import { CustomLogger } from '../../utils/logging/custom.logger';

describe('PurchasesService', () => {
  let service: PurchasesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PurchasesService, CustomLogger],
    }).compile();

    service = module.get<PurchasesService>(PurchasesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
