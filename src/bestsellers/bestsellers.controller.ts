import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BestsellersService } from './bestsellers.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Controller('bestsellers')
export class BestsellersController {
  constructor(private readonly bestsellersService: BestsellersService) {}

  @Get('products')
  async getBestsellingProducts(
    @Query('limit') limit: string = '10',
    @Query('days') days: string = '30',
  ) {
    return this.bestsellersService.getBestsellingProducts(
      parseInt(limit),
      parseInt(days),
    );
  }

  @Get('categories')
  async getBestsellingCategories(
    @Query('limit') limit: string = '5',
    @Query('days') days: string = '30',
  ) {
    return this.bestsellersService.getBestsellingCategories(
      parseInt(limit),
      parseInt(days),
    );
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  async getSalesStats(@Query('days') days: string = '30') {
    return this.bestsellersService.getSalesStats(parseInt(days));
  }

  @Get('daily-sales')
  @UseGuards(AdminGuard)
  async getDailySales(@Query('days') days: string = '7') {
    return this.bestsellersService.getDailySales(parseInt(days));
  }
}
