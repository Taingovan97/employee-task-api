import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { RateLimitMiddleware } from './common/middleware/rate-limit.middleware';
import appConfig from './config/app.config';
import authConfig from './config/auth.config';
import rateLimitConfig from './config/rate-limit.config';
import redisConfig from './config/redis.config';
import weatherConfig from './config/weather.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RedisModule } from './infra/redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { UsersModule } from './modules/users/users.module';
import { WeatherModule } from './modules/weather/weather.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV ?? 'development'}`, '.env'],
      load: [
        appConfig,
        authConfig,
        redisConfig,
        rateLimitConfig,
        weatherConfig,
      ],
    }),
    RedisModule,
    UsersModule,
    AuthModule,
    TasksModule,
    WeatherModule,
  ],
  controllers: [AppController],
  providers: [AppService, RateLimitMiddleware],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RateLimitMiddleware).forRoutes('*');
  }
}
