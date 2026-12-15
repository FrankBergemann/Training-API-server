import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import {
  createUser,
  getUserById,
  getUserByEmail,
  getAllUsers,
  getAllUserNames,
  getUserByName,
  getUserIdsByName,
  getUsersByStatus,
  getUsersCnt,
  updateUser,
  updateUserByName,
  deleteUser,
  deleteUserByName,
  deleteAllUsers,
  type User,
} from '../../utils/db/base/crud-users';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AppLogger } from '../../utils/logging/custom.logger';
import { mapDbError } from '../common/db/map-db-error';


@Injectable()
export class UsersService {

  private readonly logger = new AppLogger(UsersService.name);

  async getAllUserNames() : Promise<string[] | null> {
    const input = await getAllUserNames(10, 0);
    const allUserNames: string[] = input.map( item => item.name );
    return allUserNames;
//    return ['John', 'Aileen', 'Deborah'];
  }

  async getUserByName(name: string) : Promise<User> {
    const user = await getUserByName(name);
    this.logger.debug(`User ${name}: ${JSON.stringify(user)}`);
    if (!user) {
      throw new NotFoundException(`User with name ${name} not found`);
    }
    return user;
  }

  // 404 if no user has this name, 409 if several have (users.name is UNIQUE, so only as a safeguard)
  async getUserIdByName(name: string): Promise<number> {
    const ids = await getUserIdsByName(name);
    this.logger.debug(`Ids of user name ${name}: ${JSON.stringify(ids)}`);
    if (ids.length === 0) {
      throw new NotFoundException(`User with name ${name} not found`);
    }
    if (ids.length > 1) {
      throw new ConflictException(`User name ${name} is not unique (ids: ${ids.join(', ')})`);
    }
    return ids[0];
  }

  async getUserCnt() : Promise<number | null> {
    const userCnt: number = await getUsersCnt();
    this.logger.debug(`User count: ${userCnt}`);
    return userCnt;
  }

  async createDBUser(createUserDto: CreateUserDto): Promise<User> {
    this.logger.debug(`Create user: ${JSON.stringify(createUserDto)}`);
    const newUser = await mapDbError(() => createUser(createUserDto));
//      createUserDto.name, createUserDto.age, createUserDto.email, createUserDto.status);

    return newUser;
  }

  async updateUserByName(name: string, updateData: UpdateUserDto): Promise<User> {
    this.logger.debug(`Update user ${name}: ${JSON.stringify(updateData)}`);
    // the name identifies the user and is not updated by updateUserByName()
    const { name: _name, ...updatableData } = updateData;
    if (Object.values(updatableData).every( (value) => value === undefined )) {
      throw new BadRequestException('No fields to update (allowed: email, age, status, is_active)');
    }
    // updateUserByName() throws a plain Error for an unknown name, so check first to answer with 404
    await this.getUserByName(name);
    const updatedUser = await mapDbError(() => updateUserByName(name, updateData));
    return updatedUser;
  }
  async deleteUserByName(name: string): Promise<boolean> {
    if (!await deleteUserByName(name)) {
      throw new NotFoundException(`User with name ${name} not found`);
    }
    return true;
  }

  async deleteAllUsers(): Promise<number> {
    const deletedCount = await deleteAllUsers();
    return deletedCount;
  } 
  
}