import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NestMiddleware,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NextFunction, Request, Response } from 'express';
import Redis from 'ioredis';

import { REDIS_CLIENT } from '../../infra/redis/redis.module';

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RateLimitMiddleware.name);
  private readonly limit: number;
  private readonly windowInSeconds: number;
  private readonly keyPrefix: string;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly configService: ConfigService,
  ) {
    this.limit = this.configService.get<number>('rateLimit.limit', 10);
    this.windowInSeconds = this.configService.get<number>(
      'rateLimit.windowInSeconds',
      60,
    );
    this.keyPrefix = this.configService.get<string>(
      'redis.rateLimitPrefix',
      'rate-limit',
    );
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${this.keyPrefix}:${ip}`;

    try {
      const totalHits = await this.redis.incr(key);

      if (totalHits === 1) {
        await this.redis.expire(key, this.windowInSeconds);
      }

      if (totalHits > this.limit) {
        throw new HttpException(
          'Request limit exceeded. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.warn(`Rate limit degraded mode: ${(error as Error).message}`);
    }

    next();
  }
}
