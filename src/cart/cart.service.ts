import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async addToCart(userId: string, addToCartDto: AddToCartDto) {
    const { productId, quantity } = addToCartDto;

    // Ürün kontrolü
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    if (!product.isActive) {
      throw new BadRequestException('Ürün aktif değil');
    }

    if (product.stock < quantity) {
      throw new BadRequestException('Yetersiz stok');
    }

    // Mevcut sepet öğesi kontrolü
    const existingCartItem = await this.prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (existingCartItem) {
      // Mevcut öğeyi güncelle
      const newQuantity = existingCartItem.quantity + quantity;
      
      if (product.stock < newQuantity) {
        throw new BadRequestException('Yetersiz stok');
      }

      return this.prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: newQuantity },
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
      });
    }

    // Yeni sepet öğesi oluştur
    return this.prisma.cartItem.create({
      data: {
        userId,
        productId,
        quantity,
      },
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
    });
  }

  async getCart(userId: string) {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            photos: {
              where: { isMain: true },
              take: 1,
            },
            variants: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Toplam tutarı hesapla
    const totalAmount = cartItems.reduce((total, item) => {
      return total + (item.product.price.toNumber() * item.quantity);
    }, 0);

    const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);

    return {
      items: cartItems,
      summary: {
        totalItems,
        totalAmount,
        itemCount: cartItems.length,
      },
    };
  }

  async updateCartItem(userId: string, productId: string, updateCartItemDto: UpdateCartItemDto) {
    const { quantity } = updateCartItemDto;

    const cartItem = await this.prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
      include: {
        product: true,
      },
    });

    if (!cartItem) {
      throw new NotFoundException('Sepet öğesi bulunamadı');
    }

    if (cartItem.product.stock < quantity) {
      throw new BadRequestException('Yetersiz stok');
    }

    return this.prisma.cartItem.update({
      where: { id: cartItem.id },
      data: { quantity },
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
    });
  }

  async removeFromCart(userId: string, productId: string) {
    const cartItem = await this.prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (!cartItem) {
      throw new NotFoundException('Sepet öğesi bulunamadı');
    }

    await this.prisma.cartItem.delete({
      where: { id: cartItem.id },
    });

    return { message: 'Ürün sepetten kaldırıldı' };
  }

  async clearCart(userId: string) {
    await this.prisma.cartItem.deleteMany({
      where: { userId },
    });

    return { message: 'Sepet temizlendi' };
  }

  async getCartItemCount(userId: string) {
    const totalItems = await this.prisma.cartItem.aggregate({
      where: { userId },
      _sum: { quantity: true },
    });

    return {
      count: totalItems._sum.quantity || 0,
    };
  }

  // Admin için sepet istatistikleri
  async getCartStats() {
    const [totalCarts, activeCartItems, abandonedCarts] = await Promise.all([
      this.prisma.cartItem.groupBy({
        by: ['userId'],
        _count: true,
      }),
      this.prisma.cartItem.count(),
      this.prisma.cartItem.groupBy({
        by: ['userId'],
        where: {
          createdAt: {
            lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 gün önce
          },
        },
        _count: true,
      }),
    ]);

    return {
      totalCarts: totalCarts.length,
      activeCartItems,
      abandonedCarts: abandonedCarts.length,
    };
  }

  // Sepetteki ürünlerin stok kontrolü
  async validateCartStock(userId: string) {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: true,
      },
    });

    const outOfStockItems = [];
    const lowStockItems = [];

    for (const item of cartItems) {
      if (item.product.stock === 0) {
        outOfStockItems.push(item);
      } else if (item.product.stock < item.quantity) {
        lowStockItems.push({
          ...item,
          availableStock: item.product.stock,
        });
      }
    }

    return {
      valid: outOfStockItems.length === 0 && lowStockItems.length === 0,
      outOfStockItems,
      lowStockItems,
    };
  }
}
