import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { AdminGuard } from '../admin/guards/admin.guard';
import { DiscountType } from '@prisma/client';

@Controller('campaigns')
export class CampaignsController {
  constructor(private campaignsService: CampaignsService) {}

  @Post()
  @UseGuards(AdminGuard)
  async createCampaign(@Body() body: {
    title: string;
    description?: string;
    discountType: DiscountType;
    discountValue: number;
    minAmount?: number;
    maxDiscount?: number;
    startDate: string;
    endDate: string;
    language?: string;
    cityId?: number;
  }) {
    return this.campaignsService.createCampaign({
      ...body,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
    });
  }

  @Get()
  async getAllCampaigns(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('isActive') isActive?: boolean,
    @Query('language') language = 'tr',
    @Query('cityId') cityId?: number,
  ) {
    return this.campaignsService.getAllCampaigns(
      +page,
      +limit,
      isActive,
      language,
      cityId ? +cityId : undefined,
    );
  }

  @Get('active')
  async getActiveCampaigns(
    @Query('language') language = 'tr',
    @Query('cityId') cityId?: number,
  ) {
    return this.campaignsService.getActiveCampaigns(
      language,
      cityId ? +cityId : undefined,
    );
  }

  @Get('applicable')
  async getApplicableCampaigns(
    @Query('amount') amount: number,
    @Query('language') language = 'tr',
    @Query('cityId') cityId?: number,
  ) {
    return this.campaignsService.getApplicableCampaigns(
      +amount,
      language,
      cityId ? +cityId : undefined,
    );
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  async getCampaignStats() {
    return this.campaignsService.getCampaignStats();
  }

  @Get(':id')
  async getCampaignById(@Param('id') id: string) {
    return this.campaignsService.getCampaignById(id);
  }

  @Get(':id/calculate-discount')
  async calculateDiscount(
    @Param('id') id: string,
    @Query('amount') amount: number,
  ) {
    return this.campaignsService.calculateDiscount(+amount, id);
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  async updateCampaign(@Param('id') id: string, @Body() body: {
    title?: string;
    description?: string;
    discountType?: DiscountType;
    discountValue?: number;
    minAmount?: number;
    maxDiscount?: number;
    startDate?: string;
    endDate?: string;
    isActive?: boolean;
    language?: string;
    cityId?: number;
  }) {
    const updateData: any = { ...body };
    if (body.startDate) updateData.startDate = new Date(body.startDate);
    if (body.endDate) updateData.endDate = new Date(body.endDate);
    
    return this.campaignsService.updateCampaign(id, updateData);
  }

  @Put(':id/activate')
  @UseGuards(AdminGuard)
  async activateCampaign(@Param('id') id: string) {
    return this.campaignsService.activateCampaign(id);
  }

  @Put(':id/deactivate')
  @UseGuards(AdminGuard)
  async deactivateCampaign(@Param('id') id: string) {
    return this.campaignsService.deactivateCampaign(id);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteCampaign(@Param('id') id: string) {
    return this.campaignsService.deleteCampaign(id);
  }
}
