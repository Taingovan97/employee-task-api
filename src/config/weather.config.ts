import { registerAs } from '@nestjs/config';

export default registerAs('weather', () => ({
  apiKey: process.env.OPENWEATHER_API_KEY ?? '',
  baseUrl:
    process.env.OPENWEATHER_BASE_URL ??
    'https://api.openweathermap.org/geo/1.0',
  cacheTtlSeconds: parseInt(process.env.OPENWEATHER_CACHE_TTL ?? '300', 10),
}));
