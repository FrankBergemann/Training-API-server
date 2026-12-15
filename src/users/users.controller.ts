import { Controller, Get, Post, Param, Body, Put, Delete } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { type User } from '../../utils/db/base/crud-users';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserDto } from './dto/user.dto';
import { ApiProtected } from '../auth/decorators/api-protected.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { AppLogger } from '../../utils/logging/custom.logger';

@ApiTags('users')
@ApiProtected()
@Controller('users')
export class UsersController {
//  constructor(private readonly usersService: UsersService) {}
/*
GET /users
GET /users/:id
POST /users
PATCH /users/:id
PUT /users/:id
DELETE /users/:id

export interface User {
  id?: number;
  name: string;
  email: string;
  age?: number;
  status?: string;
  is_active?: boolean;
  created_at?: Date;
}
*/

  private readonly logger = new AppLogger(UsersController.name);

  constructor(private readonly service: UsersService) {}

  @Get() // GET /users
  @ApiOkResponse({ type: [String], description: 'Names of the 10 most recent users' })
  getAllUserNames() {
//    console.log('users.controller.ts: Get all user names');
    this.logger.debug('Get user names');
    return this.service.getAllUserNames();
//    return ['Alice', 'Bob', 'Charlie'];
  }

  @Get('count')
  @ApiOkResponse({ schema: { type: 'integer', example: 3 }, description: 'Number of users' })
  getUserCnt() {
    this.logger.debug('Get user count');
    return this.service.getUserCnt();
  }

  @Get(':name')
  @ApiOkResponse({ type: UserDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown user name' })
    getOne(@Param('name') name: string) {
      this.logger.debug(`Get user ${name}`);
//      console.log('users.controller.ts: Get user:', name);
      return this.service.getUserByName(name);
  }

  @Post() // POST /users
  @ApiCreatedResponse({ type: UserDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid request body' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'name or email already exists' })
  create(@Body() createUserDto: CreateUserDto) {
    this.logger.info(`Create user ${createUserDto.name}`);
//    console.log('users.controller.ts: Creating user:', " createUserDto = ", createUserDto);
    return this.service.createDBUser(createUserDto);
  }

  @Put(':name') // PUT /users/:name
  @ApiOkResponse({ type: UserDto, description: 'The name cannot be changed' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid request body or no fields to update' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown user name' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'email already exists' })
  update(@Param('name') name: string, @Body() updateUserDto: UpdateUserDto) {
//    console.log('users.controller.ts: Updating user:', name, " updateUserDto = ", updateUserDto);
    this.logger.info(`Update user ${name}`);
    return this.service.updateUserByName(name, updateUserDto);
//    return `This action updates a #${name} user`;
  }

  @Delete(':name') // DELETE /users/:name
  @ApiOkResponse({ schema: { type: 'boolean', example: true }, description: 'User deleted' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown user name' })
  remove(@Param('name') name: string) {
//    console.log('users.controller.ts: Deleting user by name:', name);
    this.logger.info(`Delete user ${name}`);
    return this.service.deleteUserByName(name)
  }
  
  @Delete() // DELETE /users
  @ApiOkResponse({ schema: { type: 'integer', example: 3 }, description: 'Number of deleted users (their purchases are deleted too)' })
  removeAll() {
//    console.log('users.controller.ts: Deleting all users');
    this.logger.info('Delete all users');
    return this.service.deleteAllUsers();
  } 
}