import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createReviewDto: CreateReviewDto) {
    const { productId, rating, comment } = createReviewDto;

    // Ürün kontrolü
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    // Kullanıcının bu ürünü satın alıp almadığını kontrol et
    const hasPurchased = await this.prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: 'DELIVERED',
        },
      },
    });

    if (!hasPurchased) {
      throw new BadRequestException('Bu ürünü satın almadan yorum yapamazsınız');
    }

    // Daha önce yorum yapıp yapmadığını kontrol et
    const existingReview = await this.prisma.review.findFirst({
      where: { userId, productId },
    });

    if (existingReview) {
      throw new BadRequestException('Bu ürün için zaten yorum yapmışsınız');
    }

    return this.prisma.review.create({
      data: {
        userId,
        productId,
        rating,
        comment,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        product: {
          select: {
            name: true,
          },
        },
      },
    });
  }

  async findByProduct(productId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { 
          productId,
          isActive: true,
        },
        skip,
        take: limit,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.count({
        where: { 
          productId,
          isActive: true,
        },
      }),
    ]);

    // Puan dağılımını hesapla
    const ratingDistribution = await this.prisma.review.groupBy({
      by: ['rating'],
      where: { 
        productId,
        isActive: true,
      },
      _count: { rating: true },
    });

    const avgRating = await this.prisma.review.aggregate({
      where: { 
        productId,
        isActive: true,
      },
      _avg: { rating: true },
    });

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        avgRating: avgRating._avg.rating || 0,
        totalReviews: total,
        ratingDistribution: ratingDistribution.reduce((acc, curr) => {
          acc[curr.rating] = curr._count.rating;
          return acc;
        }, {} as Record<number, number>),
      },
    };
  }

  async findByUser(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          product: {
            select: {
              name: true,
              photos: {
                where: { isMain: true },
                take: 1,
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.count({ where: { userId } }),
    ]);

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        product: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Yorum bulunamadı');
    }

    return review;
  }

  async update(id: string, userId: string, updateReviewDto: UpdateReviewDto) {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Yorum bulunamadı');
    }

    if (review.userId !== userId) {
      throw new ForbiddenException('Bu yorumu düzenleme yetkiniz yok');
    }

    return this.prisma.review.update({
      where: { id },
      data: updateReviewDto,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        product: {
          select: {
            name: true,
          },
        },
      },
    });
  }

  async remove(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Yorum bulunamadı');
    }

    if (review.userId !== userId) {
      throw new ForbiddenException('Bu yorumu silme yetkiniz yok');
    }

    await this.prisma.review.delete({
      where: { id },
    });

    return { message: 'Yorum başarıyla silindi' };
  }

  // Admin işlemleri
  async toggleStatus(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Yorum bulunamadı');
    }

    return this.prisma.review.update({
      where: { id },
      data: { isActive: !review.isActive },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        product: {
          select: {
            name: true,
          },
        },
      },
    });
  }

  async getReviewStats() {
    const [totalReviews, activeReviews, avgRating, recentReviews] = await Promise.all([
      this.prisma.review.count(),
      this.prisma.review.count({ where: { isActive: true } }),
      this.prisma.review.aggregate({
        where: { isActive: true },
        _avg: { rating: true },
      }),
      this.prisma.review.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Son 7 gün
          },
        },
      }),
    ]);

    return {
      totalReviews,
      activeReviews,
      avgRating: avgRating._avg.rating || 0,
      recentReviews,
    };
  }
}
