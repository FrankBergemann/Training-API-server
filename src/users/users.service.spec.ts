import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CustomLogger } from '../../utils/logging/custom.logger';
import { getUserIdsByName } from '../../utils/db/base/crud-users';

// No database in unit tests: only the id lookup is replaced, the other functions stay real
jest.mock('../../utils/db/base/crud-users', () => ({
  ...jest.requireActual('../../utils/db/base/crud-users'),
  getUserIdsByName: jest.fn(),
}));
const mockedGetUserIdsByName = getUserIdsByName as jest.MockedFunction<typeof getUserIdsByName>;

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, CustomLogger],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getUserIdByName', () => {
    it('returns the id of the only match', async () => {
      mockedGetUserIdsByName.mockResolvedValue([7]);
      await expect(service.getUserIdByName('Name')).resolves.toBe(7);
      expect(mockedGetUserIdsByName).toHaveBeenCalledWith('Name');
    });

    it('throws 404 without a match', async () => {
      mockedGetUserIdsByName.mockResolvedValue([]);
      await expect(service.getUserIdByName('Name')).rejects.toThrow(NotFoundException);
    });

    it('throws 409 for several matches', async () => {
      mockedGetUserIdsByName.mockResolvedValue([7, 9]);
      await expect(service.getUserIdByName('Name')).rejects.toThrow(ConflictException);
      await expect(service.getUserIdByName('Name')).rejects.toThrow('User name Name is not unique (ids: 7, 9)');
    });
  });
});
