import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { SlidersService } from './sliders.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Controller('sliders')
export class SlidersController {
  constructor(private slidersService: SlidersService) {}

  @Post()
  @UseGuards(AdminGuard)
  async createSlider(@Body() body: {
    title: string;
    description?: string;
    image: string;
    link?: string;
    order?: number;
    language?: string;
  }) {
    return this.slidersService.createSlider(body);
  }

  @Get()
  async getAllSliders(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('isActive') isActive?: boolean,
    @Query('language') language = 'tr',
  ) {
    return this.slidersService.getAllSliders(+page, +limit, isActive, language);
  }

  @Get('active')
  async getActiveSliders(@Query('language') language = 'tr') {
    return this.slidersService.getActiveSliders(language);
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  async getSliderStats() {
    return this.slidersService.getSliderStats();
  }

  @Get(':id')
  @UseGuards(AdminGuard)
  async getSliderById(@Param('id') id: string) {
    return this.slidersService.getSliderById(id);
  }

  @Put('reorder')
  @UseGuards(AdminGuard)
  async reorderSliders(@Body() body: { sliderOrders: { id: string; order: number }[] }) {
    return this.slidersService.reorderSliders(body.sliderOrders);
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  async updateSlider(@Param('id') id: string, @Body() body: {
    title?: string;
    description?: string;
    image?: string;
    link?: string;
    order?: number;
    isActive?: boolean;
    language?: string;
  }) {
    return this.slidersService.updateSlider(id, body);
  }

  @Put(':id/activate')
  @UseGuards(AdminGuard)
  async activateSlider(@Param('id') id: string) {
    return this.slidersService.activateSlider(id);
  }

  @Put(':id/deactivate')
  @UseGuards(AdminGuard)
  async deactivateSlider(@Param('id') id: string) {
    return this.slidersService.deactivateSlider(id);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteSlider(@Param('id') id: string) {
    return this.slidersService.deleteSlider(id);
  }
}
