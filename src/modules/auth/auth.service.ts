import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './types/jwt-payload';
import { normalizeJwtExpiration } from './utils/jwt-expiration.util';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(payload: RegisterDto) {
    const existingUser = await this.usersService.findByUsername(
      payload.username,
    );
    if (existingUser) {
      throw new BadRequestException('Username already taken');
    }

    const saltRounds = this.configService.get<number>(
      'auth.bcryptSaltRounds',
      10,
    );
    const passwordHash = await bcrypt.hash(payload.password, saltRounds);

    const user = await this.usersService.create({
      username: payload.username,
      passwordHash,
    });

    const accessToken = await this.generateToken(user.id, user.username);
    return { user: this.publicProfile(user), accessToken };
  }

  async login(payload: LoginDto) {
    const user = await this.usersService.findByUsername(payload.username);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPassword = await bcrypt.compare(
      payload.password,
      user.passwordHash,
    );
    if (!validPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.generateToken(user.id, user.username);
    return { user: this.publicProfile(user), accessToken };
  }

  async validateUser(username: string, password: string) {
    const user = await this.usersService.findByUsername(username);
    if (!user) {
      return null;
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    return matches ? user : null;
  }

  async verifyPayload(payload: JwtPayload) {
    return this.usersService.findById(payload.sub);
  }

  private async generateToken(userId: string, username: string) {
    const expiresIn = normalizeJwtExpiration(
      this.configService.get<string>('auth.jwtExpiration', '1h'),
    );
    return this.jwtService.signAsync({ sub: userId, username }, { expiresIn });
  }

  private publicProfile(user: {
    id: string;
    username: string;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      username: user.username,
      createdAt: user.createdAt,
    };
  }
}
