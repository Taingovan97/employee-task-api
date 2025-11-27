import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import Redis from 'ioredis';

import { REDIS_CLIENT } from '../../infra/redis/redis.module';
import { WeatherQueryDto } from './dto/weather-query.dto';

@Injectable()
export class WeatherService {
  private readonly cachePrefix: string;
  private readonly cacheTtl: number;
  private readonly apiBaseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    this.cachePrefix = this.configService.get<string>(
      'redis.weatherCachePrefix',
      'weather-cache',
    );
    this.cacheTtl = this.configService.get<number>(
      'weather.cacheTtlSeconds',
      300,
    );
    this.apiBaseUrl = this.configService.get<string>(
      'weather.baseUrl',
      'https://api.openweathermap.org/geo/1.0',
    );
  }

  async geocode(query: WeatherQueryDto) {
    const cacheKey = `${this.cachePrefix}:${query.city}:${query.state ?? 'all'}:${query.countryCode ?? 'all'}:${query.limit ?? 1}`;
    const cachedValue = await this.redis.get(cacheKey);
    if (cachedValue) {
      return JSON.parse(cachedValue);
    }

    const apiKey = this.configService.get<string>('weather.apiKey');
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'OpenWeatherMap API key is not configured',
      );
    }

    const qSegments = [query.city];
    if (query.state) {
      qSegments.push(query.state);
    }
    if (query.countryCode) {
      qSegments.push(query.countryCode);
    }

    const endpoint = `${this.apiBaseUrl}/direct`;
    const response = await firstValueFrom(
      this.httpService.get(endpoint, {
        params: {
          q: qSegments.join(','),
          limit: query.limit ?? 1,
          appid: apiKey,
        },
      }),
    );

    const payload = response.data;
    await this.redis.set(
      cacheKey,
      JSON.stringify(payload),
      'EX',
      this.cacheTtl,
    );

    return payload;
  }
}
