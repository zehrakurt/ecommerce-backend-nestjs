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
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto, OrderStatus } from './dto/update-order-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { Request } from 'express';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() createOrderDto: CreateOrderDto, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.ordersService.create(userId, createOrderDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Req() req: Request,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    const userId = req.user['sub'];
    return this.ordersService.findAll(userId, parseInt(page), parseInt(limit));
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard)
  async cancel(@Param('id') id: string, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.ordersService.cancel(id, userId);
  }

  // Admin routes
  @Get('admin/all')
  @UseGuards(AdminGuard)
  async findAllAdmin(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('status') status?: OrderStatus,
  ) {
    return this.ordersService.findAllAdmin(parseInt(page), parseInt(limit), status);
  }

  @Patch('admin/:id/status')
  @UseGuards(AdminGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, updateOrderStatusDto);
  }

  @Get('admin/stats')
  @UseGuards(AdminGuard)
  async getOrderStats() {
    return this.ordersService.getOrderStats();
  }

  @Get('admin/best-sellers')
  @UseGuards(AdminGuard)
  async getBestSellingProducts(@Query('limit') limit: string = '10') {
    return this.ordersService.getBestSellingProducts(parseInt(limit));
  }
}
