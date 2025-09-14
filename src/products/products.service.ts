import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { CreateNutritionInfoDto } from './dto/create-nutrition-info.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createProductDto: CreateProductDto) {
    const { categoryId, variants, nutritionInfo, ingredients, photos, ...productData } = createProductDto;

    // Kategori kontrolü
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    if (!category.isActive) {
      throw new BadRequestException('Kategori aktif değil');
    }

    return this.prisma.product.create({
      data: {
        ...productData,
        categoryId,
        ...(variants && {
          variants: {
            create: variants,
          },
        }),
        ...(nutritionInfo && {
          nutritionInfo: {
            create: nutritionInfo,
          },
        }),
        ...(ingredients && {
          ingredients: {
            create: ingredients.map(name => ({ name })),
          },
        }),
        ...(photos && {
          photos: {
            create: photos,
          },
        }),
      },
      include: {
        category: true,
        variants: true,
        nutritionInfo: true,
        ingredients: true,
        photos: true,
      },
    });
  }

  async findAll(page: number = 1, limit: number = 20, categoryId?: string, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = { isActive: true };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
          photos: {
            where: { isMain: true },
            take: 1,
          },
          variants: true,
          _count: {
            select: {
              reviews: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        photos: true,
        variants: true,
        nutritionInfo: true,
        ingredients: true,
        reviews: {
          where: { isActive: true },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    // Ortalama puan hesapla
    const avgRating = await this.prisma.review.aggregate({
      where: { productId: id, isActive: true },
      _avg: { rating: true },
    });

    return {
      ...product,
      avgRating: avgRating._avg.rating || 0,
    };
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const { categoryId, variants, nutritionInfo, ingredients, photos, ...productData } = updateProductDto;

    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    // Kategori kontrolü (eğer güncelleniyor ise)
    if (categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        throw new NotFoundException('Kategori bulunamadı');
      }

      if (!category.isActive) {
        throw new BadRequestException('Kategori aktif değil');
      }
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        ...productData,
        ...(categoryId && { categoryId }),
      },
      include: {
        category: true,
        variants: true,
        nutritionInfo: true,
        ingredients: true,
        photos: true,
      },
    });
  }

  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    await this.prisma.product.delete({
      where: { id },
    });

    return { message: 'Ürün başarıyla silindi' };
  }

  async toggleStatus(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    return this.prisma.product.update({
      where: { id },
      data: { isActive: !product.isActive },
      include: {
        category: true,
        variants: true,
        photos: true,
      },
    });
  }

  // Varyant yönetimi
  async addVariant(productId: string, createVariantDto: CreateProductVariantDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    return this.prisma.productVariant.create({
      data: {
        ...createVariantDto,
        productId,
      },
    });
  }

  async updateVariant(variantId: string, updateVariantDto: CreateProductVariantDto) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
    });

    if (!variant) {
      throw new NotFoundException('Varyant bulunamadı');
    }

    return this.prisma.productVariant.update({
      where: { id: variantId },
      data: updateVariantDto,
    });
  }

  async removeVariant(variantId: string) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
    });

    if (!variant) {
      throw new NotFoundException('Varyant bulunamadı');
    }

    await this.prisma.productVariant.delete({
      where: { id: variantId },
    });

    return { message: 'Varyant başarıyla silindi' };
  }

  // Besin değerleri yönetimi
  async updateNutritionInfo(productId: string, nutritionInfoDto: CreateNutritionInfoDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    return this.prisma.nutritionInfo.upsert({
      where: { productId },
      update: nutritionInfoDto,
      create: {
        ...nutritionInfoDto,
        productId,
      },
    });
  }

  // İçindekiler yönetimi
  async updateIngredients(productId: string, ingredients: string[]) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    // Mevcut içindekileri sil
    await this.prisma.ingredient.deleteMany({
      where: { productId },
    });

    // Yeni içindekileri ekle
    await this.prisma.ingredient.createMany({
      data: ingredients.map(name => ({
        name,
        productId,
      })),
    });

    return { message: 'İçindekiler başarıyla güncellendi' };
  }

  // Fotoğraf yönetimi
  async addPhoto(productId: string, photoData: { url: string; alt?: string; isMain?: boolean }) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Ürün bulunamadı');
    }

    // Eğer ana fotoğraf olarak işaretlenmişse, diğerlerini ana olmaktan çıkar
    if (photoData.isMain) {
      await this.prisma.productPhoto.updateMany({
        where: { productId, isMain: true },
        data: { isMain: false },
      });
    }

    return this.prisma.productPhoto.create({
      data: {
        ...photoData,
        productId,
      },
    });
  }

  async removePhoto(photoId: string) {
    const photo = await this.prisma.productPhoto.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new NotFoundException('Fotoğraf bulunamadı');
    }

    await this.prisma.productPhoto.delete({
      where: { id: photoId },
    });

    return { message: 'Fotoğraf başarıyla silindi' };
  }

  async setMainPhoto(photoId: string) {
    const photo = await this.prisma.productPhoto.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new NotFoundException('Fotoğraf bulunamadı');
    }

    // Diğer fotoğrafları ana olmaktan çıkar
    await this.prisma.productPhoto.updateMany({
      where: { productId: photo.productId, isMain: true },
      data: { isMain: false },
    });

    // Bu fotoğrafı ana yap
    return this.prisma.productPhoto.update({
      where: { id: photoId },
      data: { isMain: true },
    });
  }
}
