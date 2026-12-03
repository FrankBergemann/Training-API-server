import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';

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
import { CustomLogger } from '../../utils/logging/custom.logger';
import { mapDbError } from '../common/db/map-db-error';


@Injectable()
export class UsersService {

  constructor(private logger: CustomLogger){}

  async getAllUserNames() : Promise<string[] | null> {
    const input = await getAllUserNames(10, 0);
    const allUserNames: string[] = input.map( item => item.name );
    return allUserNames;
//    return ['John', 'Aileen', 'Deborah'];
  }

  async getUserByName(name: string) : Promise<User> {
    const user = await getUserByName(name);
    this.logger.log('users.services.ts: Get user by name:' + " user = " + user);
    if (!user) {
      throw new NotFoundException(`User with name ${name} not found`);
    }
    return user;
  }

  // 404 if no user has this name, 409 if several have (users.name is UNIQUE, so only as a safeguard)
  async getUserIdByName(name: string): Promise<number> {
    const ids = await getUserIdsByName(name);
    this.logger.log('users.services.ts: Get user id by name:' + name + " ids = " + JSON.stringify(ids));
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
    this.logger.log('users.services.ts: Get user count:' + " userCnt = " + userCnt);
    return userCnt;
  }

  async createDBUser(createUserDto: CreateUserDto): Promise<User> {
    this.logger.log('users.services.ts: Creating user:' + createUserDto);
    const newUser = await mapDbError(() => createUser(createUserDto));
//      createUserDto.name, createUserDto.age, createUserDto.email, createUserDto.status);

    return newUser;
  }

  async updateUserByName(name: string, updateData: UpdateUserDto): Promise<User> {
    this.logger.log('users.services.ts: Updating user:' + name + " updateData = " + updateData);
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
    this.logger.log('users.services.ts: Deleting user by name:'+ name);
    if (!await deleteUserByName(name)) {
      throw new NotFoundException(`User with name ${name} not found`);
    }
    return true;
  }

  async deleteAllUsers(): Promise<number> {
    this.logger.log('users.services.ts: Deleting all users');
    const deletedCount = await deleteAllUsers();
    return deletedCount;
  } 
  
}