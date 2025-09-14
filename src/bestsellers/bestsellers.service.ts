import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BestsellersService {
  constructor(private readonly prisma: PrismaService) {}

  async getBestsellingProducts(limit: number = 10, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const bestsellers = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          status: 'DELIVERED',
          createdAt: {
            gte: startDate,
          },
        },
      },
      _sum: {
        quantity: true,
      },
      _count: {
        productId: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: limit,
    });

    const productIds = bestsellers.map(item => item.productId);
    const products = await this.prisma.product.findMany({
      where: { 
        id: { in: productIds },
        isActive: true,
      },
      include: {
        photos: {
          where: { isMain: true },
          take: 1,
        },
        category: {
          select: {
            name: true,
          },
        },
      },
    });

    return bestsellers.map((seller, index) => {
      const product = products.find(p => p.id === seller.productId);
      return {
        rank: index + 1,
        product,
        totalSold: seller._sum.quantity || 0,
        orderCount: seller._count.productId,
      };
    }).filter(item => item.product); // Sadece aktif ürünleri döndür
  }

  async getBestsellingCategories(limit: number = 5, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const categoryStats = await this.prisma.orderItem.findMany({
      where: {
        order: {
          status: 'DELIVERED',
          createdAt: {
            gte: startDate,
          },
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    // Kategori bazında satış istatistikleri
    const categoryMap = new Map();
    
    categoryStats.forEach(item => {
      const categoryId = item.product.categoryId;
      const categoryName = item.product.category?.name || 'Kategorisiz';
      
      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, {
          categoryId,
          categoryName,
          totalSold: 0,
          orderCount: 0,
          revenue: 0,
        });
      }
      
      const category = categoryMap.get(categoryId);
      category.totalSold += item.quantity;
      category.orderCount += 1;
      category.revenue += item.price.toNumber() * item.quantity;
    });

    return Array.from(categoryMap.values())
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, limit)
      .map((category, index) => ({
        rank: index + 1,
        ...category,
      }));
  }

  async getSalesStats(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [totalSales, totalRevenue, totalOrders, avgOrderValue] = await Promise.all([
      this.prisma.orderItem.aggregate({
        where: {
          order: {
            status: 'DELIVERED',
            createdAt: {
              gte: startDate,
            },
          },
        },
        _sum: {
          quantity: true,
        },
      }),
      this.prisma.order.aggregate({
        where: {
          status: 'DELIVERED',
          createdAt: {
            gte: startDate,
          },
        },
        _sum: {
          totalAmount: true,
        },
      }),
      this.prisma.order.count({
        where: {
          status: 'DELIVERED',
          createdAt: {
            gte: startDate,
          },
        },
      }),
      this.prisma.order.aggregate({
        where: {
          status: 'DELIVERED',
          createdAt: {
            gte: startDate,
          },
        },
        _avg: {
          totalAmount: true,
        },
      }),
    ]);

    return {
      period: `Son ${days} gün`,
      totalSales: totalSales._sum.quantity || 0,
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      totalOrders,
      avgOrderValue: avgOrderValue._avg.totalAmount || 0,
    };
  }

  async getDailySales(days: number = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const dailySales = await this.prisma.order.findMany({
      where: {
        status: 'DELIVERED',
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
        totalAmount: true,
        items: {
          select: {
            quantity: true,
          },
        },
      },
    });

    // Günlük satış verilerini grupla
    const salesByDate = new Map();
    
    dailySales.forEach(order => {
      const date = order.createdAt.toISOString().split('T')[0];
      const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
      
      if (!salesByDate.has(date)) {
        salesByDate.set(date, {
          date,
          revenue: 0,
          orders: 0,
          items: 0,
        });
      }
      
      const dayData = salesByDate.get(date);
      dayData.revenue += order.totalAmount.toNumber();
      dayData.orders += 1;
      dayData.items += totalItems;
    });

    return Array.from(salesByDate.values()).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }
}
