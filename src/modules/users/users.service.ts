import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findById(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(
    createUserDto: CreateUserDto,
  ): Promise<{ statusCode: number; message: string; data: User }> {
    const createdUser = this.userRepository.create(createUserDto);
    const savedUser = await this.userRepository.save(createdUser);
    return formatResponse(HttpStatus.CREATED, Messages.USER_CREATED, savedUser);
  }

  async findAll(): Promise<{
    statusCode: number;
    message: string;
    data: User[];
  }> {
    const users = await this.userRepository.find();
    return formatResponse(HttpStatus.OK, Messages.USERS_RETRIEVED, users);
  }

  async findOne(
    id: number,
  ): Promise<{ statusCode: number; message: string; data: User }> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`${Messages.USER_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.USER_RETRIEVED, user);
  }

  async update(
    id: number,
    updateUserDto: UpdateUserDto,
  ): Promise<{ statusCode: number; message: string; data: User }> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`${Messages.USER_NOT_FOUND} id: ${id}`);
    }
    const payload: Partial<User> = { ...updateUserDto };
    if (!payload.password) {
      delete payload.password;
    }

    const updatedUser = await this.userRepository.save({
      ...user,
      ...payload,
    });

    return formatResponse(HttpStatus.OK, Messages.USER_UPDATED, updatedUser);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.userRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.USER_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.USER_DELETED, null);
  }
}
