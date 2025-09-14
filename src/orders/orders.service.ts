import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto, OrderStatus } from './dto/update-order-status.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createOrderDto: CreateOrderDto) {
    const { addressId, notes } = createOrderDto;

    // Adres kontrolü
    const address = await this.prisma.address.findFirst({
      where: { 
        id: addressId,
        userId,
      },
    });

    if (!address) {
      throw new NotFoundException('Adres bulunamadı');
    }

    // Sepet kontrolü
    const cartItems = await this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: true,
      },
    });

    if (cartItems.length === 0) {
      throw new BadRequestException('Sepetiniz boş');
    }

    // Stok kontrolü
    for (const item of cartItems) {
      if (item.product.stock < item.quantity) {
        throw new BadRequestException(`${item.product.name} için yetersiz stok`);
      }
    }

    // Toplam tutarı hesapla
    const totalAmount = cartItems.reduce((total, item) => {
      return total + (item.product.price.toNumber() * item.quantity);
    }, 0);

    // Sipariş numarası oluştur
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Transaction ile sipariş oluştur
    const order = await this.prisma.$transaction(async (prisma) => {
      // Sipariş oluştur
      const newOrder = await prisma.order.create({
        data: {
          orderNumber,
          userId,
          addressId,
          totalAmount,
          notes,
          status: 'PENDING',
        },
      });

      // Sipariş öğelerini oluştur
      for (const item of cartItems) {
        await prisma.orderItem.create({
          data: {
            orderId: newOrder.id,
            productId: item.productId,
            quantity: item.quantity,
            price: item.product.price,
          },
        });

        // Stok güncelle
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      // Sepeti temizle
      await prisma.cartItem.deleteMany({
        where: { userId },
      });

      return newOrder;
    });

    // Sipariş detaylarını getir
    return this.findOne(order.id);
  }

  async findAll(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          items: {
            include: {
              product: {
                include: {
                  photos: {
                    where: { isMain: true },
                    take: 1,
                  },
                },
              },
            },
          },
          address: {
            include: {
              district: {
                include: {
                  city: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              include: {
                photos: {
                  where: { isMain: true },
                  take: 1,
                },
              },
            },
          },
        },
        address: {
          include: {
            district: {
              include: {
                city: true,
              },
            },
          },
        },
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Sipariş bulunamadı');
    }

    return order;
  }

  async cancel(id: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { 
        id,
        userId,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Sipariş bulunamadı');
    }

    if (order.status !== 'PENDING' && order.status !== 'CONFIRMED') {
      throw new BadRequestException('Bu sipariş iptal edilemez');
    }

    // Transaction ile iptal işlemi
    await this.prisma.$transaction(async (prisma) => {
      // Sipariş durumunu güncelle
      await prisma.order.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });

      // Stokları geri ekle
      for (const item of order.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });
      }
    });

    return { message: 'Sipariş başarıyla iptal edildi' };
  }

  // Admin işlemleri
  async findAllAdmin(page: number = 1, limit: number = 10, status?: OrderStatus) {
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        include: {
          items: {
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
          },
          address: {
            include: {
              district: {
                include: {
                  city: true,
                },
              },
            },
          },
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateStatus(id: string, updateOrderStatusDto: UpdateOrderStatusDto) {
    const { status } = updateOrderStatusDto;

    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Sipariş bulunamadı');
    }

    return this.prisma.order.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }

  async getOrderStats() {
    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      recentOrders,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: 'PENDING' } }),
      this.prisma.order.count({ where: { status: 'DELIVERED' } }),
      this.prisma.order.count({ where: { status: 'CANCELLED' } }),
      this.prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Son 7 gün
          },
        },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      recentOrders,
    };
  }

  async getBestSellingProducts(limit: number = 10) {
    const bestSellers = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true },
      _count: { productId: true },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: limit,
    });

    const productIds = bestSellers.map(item => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        photos: {
          where: { isMain: true },
          take: 1,
        },
      },
    });

    return bestSellers.map(seller => {
      const product = products.find(p => p.id === seller.productId);
      return {
        product,
        totalSold: seller._sum.quantity,
        orderCount: seller._count.productId,
      };
    });
  }
}
