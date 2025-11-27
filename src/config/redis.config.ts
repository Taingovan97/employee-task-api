import { registerAs } from '@nestjs/config';

const buildRedisUrl = () => {
  const explicitUrl = process.env.REDIS_URL;
  if (explicitUrl) {
    return explicitUrl;
  }

  const host = process.env.REDIS_HOST ?? 'localhost';
  const port = process.env.REDIS_PORT ?? '6379';
  const password = process.env.REDIS_PASSWORD;
  const protocol = process.env.REDIS_TLS === 'true' ? 'rediss' : 'redis';
  const credentials = password ? `:${encodeURIComponent(password)}@` : '';

  return `${protocol}://${credentials}${host}:${port}`;
};

const parsePort = (port?: string) => {
  const value = Number(port);
  return Number.isNaN(value) ? 6379 : value;
};

export default registerAs('redis', () => ({
  url: buildRedisUrl(),
  host: process.env.REDIS_HOST ?? 'localhost',
  port: parsePort(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
  rateLimitPrefix: process.env.REDIS_RATE_LIMIT_PREFIX ?? 'rate-limit',
  weatherCachePrefix: process.env.REDIS_WEATHER_PREFIX ?? 'weather-cache',
}));
