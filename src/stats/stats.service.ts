import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prismaa/prisma.service';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getReviewStats() {
    const [
      totalReviews,
      activeReviews,
      avgRating,
      recentReviews,
      ratingDistribution,
      topRatedProducts,
    ] = await Promise.all([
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
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { isActive: true },
        _count: { rating: true },
      }),
      this.prisma.review.groupBy({
        by: ['productId'],
        where: { isActive: true },
        _avg: { rating: true },
        _count: { productId: true },
        having: {
          productId: {
            _count: {
              gte: 3, // En az 3 yorumu olan ürünler
            },
          },
        },
        orderBy: {
          _avg: {
            rating: 'desc',
          },
        },
        take: 10,
      }),
    ]);

    // En yüksek puanlı ürünlerin detaylarını getir
    const productIds = topRatedProducts.map(item => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        photos: {
          where: { isMain: true },
          take: 1,
        },
      },
    });

    const topRatedWithDetails = topRatedProducts.map(item => {
      const product = products.find(p => p.id === item.productId);
      return {
        product,
        avgRating: item._avg.rating,
        reviewCount: item._count.productId,
      };
    });

    return {
      totalReviews,
      activeReviews,
      avgRating: avgRating._avg.rating || 0,
      recentReviews,
      ratingDistribution: ratingDistribution.reduce((acc, curr) => {
        acc[curr.rating] = curr._count.rating;
        return acc;
      }, {} as Record<number, number>),
      topRatedProducts: topRatedWithDetails,
    };
  }

  async getProductReviewStats(productId: string) {
    const [
      totalReviews,
      avgRating,
      ratingDistribution,
      recentReviews,
    ] = await Promise.all([
      this.prisma.review.count({
        where: { productId, isActive: true },
      }),
      this.prisma.review.aggregate({
        where: { productId, isActive: true },
        _avg: { rating: true },
      }),
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { productId, isActive: true },
        _count: { rating: true },
      }),
      this.prisma.review.findMany({
        where: { productId, isActive: true },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
    ]);

    return {
      totalReviews,
      avgRating: avgRating._avg.rating || 0,
      ratingDistribution: ratingDistribution.reduce((acc, curr) => {
        acc[curr.rating] = curr._count.rating;
        return acc;
      }, {} as Record<number, number>),
      recentReviews,
    };
  }

  async getUserReviewStats(userId: string) {
    const [
      totalReviews,
      avgGivenRating,
      reviewsByRating,
      recentReviews,
    ] = await Promise.all([
      this.prisma.review.count({ where: { userId } }),
      this.prisma.review.aggregate({
        where: { userId },
        _avg: { rating: true },
      }),
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { userId },
        _count: { rating: true },
      }),
      this.prisma.review.findMany({
        where: { userId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

    return {
      totalReviews,
      avgGivenRating: avgGivenRating._avg.rating || 0,
      reviewsByRating: reviewsByRating.reduce((acc, curr) => {
        acc[curr.rating] = curr._count.rating;
        return acc;
      }, {} as Record<number, number>),
      recentReviews,
    };
  }

  async getMonthlyReviewStats(months: number = 6) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const monthlyStats = await this.prisma.review.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
        rating: true,
        isActive: true,
      },
    });

    // Aylık istatistikleri grupla
    const statsByMonth = new Map();
    
    monthlyStats.forEach(review => {
      const monthKey = review.createdAt.toISOString().substring(0, 7); // YYYY-MM
      
      if (!statsByMonth.has(monthKey)) {
        statsByMonth.set(monthKey, {
          month: monthKey,
          totalReviews: 0,
          activeReviews: 0,
          totalRating: 0,
          avgRating: 0,
        });
      }
      
      const monthData = statsByMonth.get(monthKey);
      monthData.totalReviews += 1;
      if (review.isActive) {
        monthData.activeReviews += 1;
        monthData.totalRating += review.rating;
      }
    });

    // Ortalama puanları hesapla
    statsByMonth.forEach(monthData => {
      if (monthData.activeReviews > 0) {
        monthData.avgRating = monthData.totalRating / monthData.activeReviews;
      }
    });

    return Array.from(statsByMonth.values()).sort((a, b) => 
      a.month.localeCompare(b.month)
    );
  }

  async getReviewModerationStats() {
    const [
      pendingReviews,
      approvedReviews,
      rejectedReviews,
      flaggedReviews,
    ] = await Promise.all([
      this.prisma.review.count({
        where: { isActive: null }, // Bekleyen yorumlar
      }),
      this.prisma.review.count({
        where: { isActive: true },
      }),
      this.prisma.review.count({
        where: { isActive: false },
      }),
      this.prisma.review.count({
        where: {
          AND: [
            { rating: { lte: 2 } }, // Düşük puan
            { comment: { not: null } }, // Yorum var
          ],
        },
      }),
    ]);

    return {
      pendingReviews,
      approvedReviews,
      rejectedReviews,
      flaggedReviews,
      totalReviews: pendingReviews + approvedReviews + rejectedReviews,
    };
  }
}
