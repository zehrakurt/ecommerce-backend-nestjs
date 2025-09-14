import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SlidersService {
  constructor(private prisma: PrismaService) {}

  async createSlider(data: {
    title: string;
    description?: string;
    image: string;
    link?: string;
    order?: number;
    language?: string;
  }) {
    return this.prisma.slider.create({
      data: {
        title: data.title,
        description: data.description,
        image: data.image,
        link: data.link,
        order: data.order || 0,
        language: data.language || 'tr',
      },
    });
  }

  async getAllSliders(
    page = 1,
    limit = 20,
    isActive?: boolean,
    language = 'tr',
  ) {
    const skip = (page - 1) * limit;
    const where: any = { language };
    
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [sliders, total] = await Promise.all([
      this.prisma.slider.findMany({
        where,
        orderBy: { order: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.slider.count({ where }),
    ]);

    return {
      sliders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getActiveSliders(language = 'tr') {
    return this.prisma.slider.findMany({
      where: {
        language,
        isActive: true,
      },
      orderBy: { order: 'asc' },
    });
  }

  async getSliderById(id: string) {
    const slider = await this.prisma.slider.findUnique({
      where: { id },
    });

    if (!slider) {
      throw new NotFoundException('Slider not found');
    }

    return slider;
  }

  async updateSlider(id: string, data: {
    title?: string;
    description?: string;
    image?: string;
    link?: string;
    order?: number;
    isActive?: boolean;
    language?: string;
  }) {
    return this.prisma.slider.update({
      where: { id },
      data,
    });
  }

  async deleteSlider(id: string) {
    return this.prisma.slider.delete({
      where: { id },
    });
  }

  async activateSlider(id: string) {
    return this.prisma.slider.update({
      where: { id },
      data: { isActive: true },
    });
  }

  async deactivateSlider(id: string) {
    return this.prisma.slider.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async reorderSliders(sliderOrders: { id: string; order: number }[]) {
    const updatePromises = sliderOrders.map(({ id, order }) =>
      this.prisma.slider.update({
        where: { id },
        data: { order },
      })
    );

    return Promise.all(updatePromises);
  }

  async getSliderStats() {
    const [totalSliders, activeSliders, inactiveSliders] = await Promise.all([
      this.prisma.slider.count(),
      this.prisma.slider.count({ where: { isActive: true } }),
      this.prisma.slider.count({ where: { isActive: false } }),
    ]);

    return {
      totalSliders,
      activeSliders,
      inactiveSliders,
    };
  }
}
