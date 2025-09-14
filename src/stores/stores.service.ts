import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StoresService {
  constructor(private prisma: PrismaService) {}

  async createStore(data: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    phone?: string;
    email?: string;
    workingHours?: string;
    cityId: number;
  }) {
    return this.prisma.store.create({
      data,
      include: {
        city: true,
      },
    });
  }

  async getAllStores(cityId?: number, isActive = true) {
    const where: any = { isActive };
    if (cityId) where.cityId = cityId;

    return this.prisma.store.findMany({
      where,
      include: {
        city: true,
        storeProducts: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                isActive: true,
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getStoreById(id: string) {
    const store = await this.prisma.store.findUnique({
      where: { id },
      include: {
        city: true,
        storeProducts: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                isActive: true,
                photos: {
                  where: { isMain: true },
                  select: { url: true, alt: true },
                },
              },
            },
          },
          where: {
            stock: { gt: 0 },
            product: { isActive: true },
          },
        },
      },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store;
  }

  async updateStore(id: string, data: {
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
    return this.prisma.store.update({
      where: { id },
      data,
      include: {
        city: true,
      },
    });
  }

  async deleteStore(id: string) {
    return this.prisma.store.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async addProductToStore(storeId: string, productId: string, stock: number) {
    return this.prisma.storeProduct.upsert({
      where: {
        storeId_productId: {
          storeId,
          productId,
        },
      },
      update: { stock },
      create: {
        storeId,
        productId,
        stock,
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            price: true,
          },
        },
      },
    });
  }

  async updateStoreProductStock(storeId: string, productId: string, stock: number) {
    return this.prisma.storeProduct.update({
      where: {
        storeId_productId: {
          storeId,
          productId,
        },
      },
      data: { stock },
    });
  }

  async removeProductFromStore(storeId: string, productId: string) {
    return this.prisma.storeProduct.delete({
      where: {
        storeId_productId: {
          storeId,
          productId,
        },
      },
    });
  }

  async getProductAvailabilityInStores(productId: string, cityId?: number) {
    const where: any = {
      productId,
      stock: { gt: 0 },
      store: { isActive: true },
    };

    if (cityId) {
      where.store.cityId = cityId;
    }

    return this.prisma.storeProduct.findMany({
      where,
      include: {
        store: {
          include: {
            city: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            price: true,
          },
        },
      },
      orderBy: {
        store: {
          name: 'asc',
        },
      },
    });
  }

  async findNearestStores(latitude: number, longitude: number, radius = 50) {
    // Using Haversine formula to calculate distance
    const stores = await this.prisma.$queryRaw`
      SELECT 
        s.*,
        c.name as city_name,
        c.plate_code,
        (
          6371 * acos(
            cos(radians(${latitude})) * 
            cos(radians(s.latitude)) * 
            cos(radians(s.longitude) - radians(${longitude})) + 
            sin(radians(${latitude})) * 
            sin(radians(s.latitude))
          )
        ) AS distance
      FROM stores s
      JOIN cities c ON s.city_id = c.id
      WHERE s.is_active = true
      HAVING distance < ${radius}
      ORDER BY distance
      LIMIT 10
    `;

    return stores;
  }

  async getStoresByProduct(productId: string, userLatitude?: number, userLongitude?: number) {
    const storeProducts = await this.prisma.storeProduct.findMany({
      where: {
        productId,
        stock: { gt: 0 },
        store: { isActive: true },
      },
      include: {
        store: {
          include: {
            city: true,
          },
        },
      },
    });

    if (userLatitude && userLongitude) {
      // Calculate distances and sort by nearest
      const storesWithDistance = storeProducts.map(sp => {
        const distance = this.calculateDistance(
          userLatitude,
          userLongitude,
          sp.store.latitude,
          sp.store.longitude
        );
        return {
          ...sp,
          distance,
        };
      });

      return storesWithDistance.sort((a, b) => a.distance - b.distance);
    }

    return storeProducts;
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  async getStoreStats(storeId?: string) {
    const where = storeId ? { storeId } : {};

    const [totalProducts, totalStock, lowStockProducts] = await Promise.all([
      this.prisma.storeProduct.count({ where }),
      this.prisma.storeProduct.aggregate({
        where,
        _sum: { stock: true },
      }),
      this.prisma.storeProduct.count({
        where: {
          ...where,
          stock: { lt: 10 },
        },
      }),
    ]);

    return {
      totalProducts,
      totalStock: totalStock._sum.stock || 0,
      lowStockProducts,
    };
  }
}
