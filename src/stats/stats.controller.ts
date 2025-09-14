import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { AdminGuard } from '../admin/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { Request } from 'express';

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('reviews')
  @UseGuards(AdminGuard)
  async getReviewStats() {
    return this.statsService.getReviewStats();
  }

  @Get('reviews/product/:productId')
  async getProductReviewStats(@Param('productId') productId: string) {
    return this.statsService.getProductReviewStats(productId);
  }

  @Get('reviews/user/my-stats')
  @UseGuards(JwtAuthGuard)
  async getUserReviewStats(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.statsService.getUserReviewStats(userId);
  }

  @Get('reviews/monthly')
  @UseGuards(AdminGuard)
  async getMonthlyReviewStats(@Query('months') months: string = '6') {
    return this.statsService.getMonthlyReviewStats(parseInt(months));
  }

  @Get('reviews/moderation')
  @UseGuards(AdminGuard)
  async getReviewModerationStats() {
    return this.statsService.getReviewModerationStats();
  }
}
