import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { WeatherController } from './weather.controller';
import { WeatherService } from './weather.service';

@Module({
  imports: [HttpModule.register({ timeout: 5000, maxRedirects: 2 })],
  controllers: [WeatherController],
  providers: [WeatherService],
})
export class WeatherModule {}
