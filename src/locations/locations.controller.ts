import { Controller, Get, Post, Param, ParseIntPipe } from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get('cities')
  async getAllCities() {
    return this.locationsService.getAllCities();
  }

  @Get('cities/:id')
  async getCityById(@Param('id', ParseIntPipe) id: number) {
    return this.locationsService.getCityById(id);
  }

  @Get('cities/:cityId/districts')
  async getDistrictsByCity(@Param('cityId', ParseIntPipe) cityId: number) {
    return this.locationsService.getDistrictsByCity(cityId);
  }

  @Get('districts/:id')
  async getDistrictById(@Param('id', ParseIntPipe) id: number) {
    return this.locationsService.getDistrictById(id);
  }

  @Post('seed-turkey-data')
  async seedTurkeyData() {
    return this.locationsService.seedTurkeyData();
  }
}
