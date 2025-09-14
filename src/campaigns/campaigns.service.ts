import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DiscountType } from '@prisma/client';

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  async createCampaign(data: {
    title: string;
    description?: string;
    discountType: DiscountType;
    discountValue: number;
    minAmount?: number;
    maxDiscount?: number;
    startDate: Date;
    endDate: Date;
    language?: string;
    cityId?: number;
  }) {
    return this.prisma.campaign.create({
      data: {
        title: data.title,
        description: data.description,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minAmount: data.minAmount,
        maxDiscount: data.maxDiscount,
        startDate: data.startDate,
        endDate: data.endDate,
        language: data.language || 'tr',
        cityId: data.cityId,
      },
      include: {
        city: true,
      },
    });
  }

  async getAllCampaigns(
    page = 1,
    limit = 20,
    isActive?: boolean,
    language = 'tr',
    cityId?: number,
  ) {
    const skip = (page - 1) * limit;
    const where: any = { language };
    
    if (isActive !== undefined) {
      where.isActive = isActive;
    }
    
    if (cityId) {
      where.OR = [
        { cityId },
        { cityId: null }, // Global campaigns
      ];
    }

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          city: true,
        },
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      campaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getActiveCampaigns(language = 'tr', cityId?: number) {
    const now = new Date();
    const where: any = {
      language,
      isActive: true,
      startDate: { lte: now },
      endDate: { gte: now },
    };

    if (cityId) {
      where.OR = [
        { cityId },
        { cityId: null }, // Global campaigns
      ];
    }

    return this.prisma.campaign.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        city: true,
      },
    });
  }

  async getCampaignById(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        city: true,
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign;
  }

  async updateCampaign(id: string, data: {
    title?: string;
    description?: string;
    discountType?: DiscountType;
    discountValue?: number;
    minAmount?: number;
    maxDiscount?: number;
    startDate?: Date;
    endDate?: Date;
    isActive?: boolean;
    language?: string;
    cityId?: number;
  }) {
    return this.prisma.campaign.update({
      where: { id },
      data,
      include: {
        city: true,
      },
    });
  }

  async deleteCampaign(id: string) {
    return this.prisma.campaign.delete({
      where: { id },
    });
  }

  async activateCampaign(id: string) {
    return this.prisma.campaign.update({
      where: { id },
      data: { isActive: true },
    });
  }

  async deactivateCampaign(id: string) {
    return this.prisma.campaign.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async calculateDiscount(
    amount: number,
    campaignId: string,
  ): Promise<{ discountAmount: number; finalAmount: number }> {
    const campaign = await this.getCampaignById(campaignId);
    
    if (!campaign.isActive) {
      return { discountAmount: 0, finalAmount: amount };
    }

    const now = new Date();
    if (now < campaign.startDate || now > campaign.endDate) {
      return { discountAmount: 0, finalAmount: amount };
    }

    if (campaign.minAmount && amount < campaign.minAmount) {
      return { discountAmount: 0, finalAmount: amount };
    }

    let discountAmount = 0;

    if (campaign.discountType === DiscountType.PERCENTAGE) {
      discountAmount = (amount * campaign.discountValue) / 100;
    } else {
      discountAmount = campaign.discountValue;
    }

    if (campaign.maxDiscount && discountAmount > campaign.maxDiscount) {
      discountAmount = campaign.maxDiscount;
    }

    const finalAmount = Math.max(0, amount - discountAmount);

    return { discountAmount, finalAmount };
  }

  async getApplicableCampaigns(
    amount: number,
    language = 'tr',
    cityId?: number,
  ) {
    const activeCampaigns = await this.getActiveCampaigns(language, cityId);
    
    const applicableCampaigns = activeCampaigns.filter(campaign => {
      return !campaign.minAmount || amount >= campaign.minAmount;
    });

    const campaignsWithDiscounts = await Promise.all(
      applicableCampaigns.map(async (campaign) => {
        const discount = await this.calculateDiscount(amount, campaign.id);
        return {
          ...campaign,
          discountAmount: discount.discountAmount,
          finalAmount: discount.finalAmount,
        };
      })
    );

    return campaignsWithDiscounts.sort((a, b) => b.discountAmount - a.discountAmount);
  }

  async getCampaignStats() {
    const now = new Date();
    
    const [totalCampaigns, activeCampaigns, expiredCampaigns, upcomingCampaigns] = await Promise.all([
      this.prisma.campaign.count(),
      this.prisma.campaign.count({
        where: {
          isActive: true,
          startDate: { lte: now },
          endDate: { gte: now },
        },
      }),
      this.prisma.campaign.count({
        where: {
          endDate: { lt: now },
        },
      }),
      this.prisma.campaign.count({
        where: {
          startDate: { gt: now },
        },
      }),
    ]);

    return {
      totalCampaigns,
      activeCampaigns,
      expiredCampaigns,
      upcomingCampaigns,
    };
  }
}
