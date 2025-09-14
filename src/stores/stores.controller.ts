import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { StoresService } from './stores.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Controller('stores')
export class StoresController {
  constructor(private storesService: StoresService) {}

  @Post()
  @UseGuards(AdminGuard)
  async createStore(@Body() body: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    phone?: string;
    email?: string;
    workingHours?: string;
    cityId: number;
  }) {
    return this.storesService.createStore(body);
  }

  @Get()
  async getAllStores(
    @Query('cityId') cityId?: number,
    @Query('isActive') isActive = true,
  ) {
    return this.storesService.getAllStores(cityId ? +cityId : undefined, isActive);
  }

  @Get('nearest')
  async findNearestStores(
    @Query('latitude') latitude: number,
    @Query('longitude') longitude: number,
    @Query('radius') radius = 50,
  ) {
    return this.storesService.findNearestStores(+latitude, +longitude, +radius);
  }

  @Get('product/:productId')
  async getStoresByProduct(
    @Param('productId') productId: string,
    @Query('latitude') latitude?: number,
    @Query('longitude') longitude?: number,
  ) {
    return this.storesService.getStoresByProduct(
      productId,
      latitude ? +latitude : undefined,
      longitude ? +longitude : undefined,
    );
  }

  @Get('product/:productId/availability')
  async getProductAvailability(
    @Param('productId') productId: string,
    @Query('cityId') cityId?: number,
  ) {
    return this.storesService.getProductAvailabilityInStores(
      productId,
      cityId ? +cityId : undefined,
    );
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  async getStoreStats(@Query('storeId') storeId?: string) {
    return this.storesService.getStoreStats(storeId);
  }

  @Get(':id')
  async getStoreById(@Param('id') id: string) {
    return this.storesService.getStoreById(id);
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  async updateStore(@Param('id') id: string, @Body() body: {
    name?: string;
    address?: string;
    latitude?: number;
    longitude?: number;
    phone?: string;
    email?: string;
    workingHours?: string;
    cityId?: number;
    isActive?: boolean;
  }) {
    return this.storesService.updateStore(id, body);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteStore(@Param('id') id: string) {
    return this.storesService.deleteStore(id);
  }

  @Post(':storeId/products')
  @UseGuards(AdminGuard)
  async addProductToStore(
    @Param('storeId') storeId: string,
    @Body() body: { productId: string; stock: number },
  ) {
    return this.storesService.addProductToStore(storeId, body.productId, body.stock);
  }

  @Put(':storeId/products/:productId')
  @UseGuards(AdminGuard)
  async updateStoreProductStock(
    @Param('storeId') storeId: string,
    @Param('productId') productId: string,
    @Body() body: { stock: number },
  ) {
    return this.storesService.updateStoreProductStock(storeId, productId, body.stock);
  }

  @Delete(':storeId/products/:productId')
  @UseGuards(AdminGuard)
  async removeProductFromStore(
    @Param('storeId') storeId: string,
    @Param('productId') productId: string,
  ) {
    return this.storesService.removeProductFromStore(storeId, productId);
  }
}
