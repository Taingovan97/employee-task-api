import { Injectable } from '@nestjs/common';

import { CreateUserDto } from './dto/create-user.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  private readonly users = new Map<string, User>();
  private userSequence = 1;

  async create(payload: CreateUserDto): Promise<User> {
    const user: User = {
      id: `usr-${this.userSequence++}`,
      username: payload.username,
      passwordHash: payload.passwordHash,
      createdAt: new Date(),
    };

    this.users.set(user.username, user);
    return user;
  }

  async findByUsername(username: string): Promise<User | undefined> {
    return this.users.get(username);
  }

  async findById(id: string): Promise<User | undefined> {
    return [...this.users.values()].find((user) => user.id === id);
  }
}
