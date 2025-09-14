import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { Request } from 'express';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() createReviewDto: CreateReviewDto, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.reviewsService.create(userId, createReviewDto);
  }

  @Get('product/:productId')
  async findByProduct(
    @Param('productId') productId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.reviewsService.findByProduct(
      productId,
      parseInt(page),
      parseInt(limit),
    );
  }

  @Get('my-reviews')
  @UseGuards(JwtAuthGuard)
  async findByUser(
    @Req() req: Request,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    const userId = req.user['sub'];
    return this.reviewsService.findByUser(userId, parseInt(page), parseInt(limit));
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.reviewsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateReviewDto: UpdateReviewDto,
    @Req() req: Request,
  ) {
    const userId = req.user['sub'];
    return this.reviewsService.update(id, userId, updateReviewDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.reviewsService.remove(id, userId);
  }

  // Admin routes
  @Patch('admin/:id/toggle-status')
  @UseGuards(AdminGuard)
  async toggleStatus(@Param('id') id: string) {
    return this.reviewsService.toggleStatus(id);
  }

  @Get('admin/stats')
  @UseGuards(AdminGuard)
  async getReviewStats() {
    return this.reviewsService.getReviewStats();
  }
}
