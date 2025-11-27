import { registerAs } from '@nestjs/config';

export default registerAs('rateLimit', () => ({
  limit: parseInt(process.env.RATE_LIMIT_MAX ?? '10', 10),
  windowInSeconds: parseInt(process.env.RATE_LIMIT_WINDOW ?? '60', 10),
}));
