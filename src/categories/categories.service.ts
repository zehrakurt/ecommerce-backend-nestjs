import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      include: {
        parent: true,
        children: {
          where: { isActive: true },
          include: {
            children: {
              where: { isActive: true },
            },
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findAllHierarchy() {
    // Ana kategorileri (parent'ı olmayan) getir
    return this.prisma.category.findMany({
      where: { 
        isActive: true,
        parentId: null,
      },
      include: {
        children: {
          where: { isActive: true },
          include: {
            children: {
              where: { isActive: true },
              include: {
                _count: {
                  select: {
                    products: true,
                  },
                },
              },
            },
            _count: {
              select: {
                products: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: {
          where: { isActive: true },
        },
        products: {
          where: { isActive: true },
          take: 10,
          select: {
            id: true,
            name: true,
            price: true,
            photos: {
              where: { isMain: true },
              take: 1,
            },
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    return category;
  }

  async create(createCategoryDto: CreateCategoryDto) {
    const { parentId, ...categoryData } = createCategoryDto;

    // Eğer parent kategori belirtilmişse kontrol et
    if (parentId) {
      const parentCategory = await this.prisma.category.findUnique({
        where: { id: parentId },
      });

      if (!parentCategory) {
        throw new NotFoundException('Üst kategori bulunamadı');
      }

      if (!parentCategory.isActive) {
        throw new BadRequestException('Üst kategori aktif değil');
      }
    }

    return this.prisma.category.create({
      data: {
        ...categoryData,
        ...(parentId && { parentId }),
      },
      include: {
        parent: true,
        children: true,
      },
    });
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    const { parentId, ...categoryData } = updateCategoryDto;

    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    // Eğer parent kategori belirtilmişse kontrol et
    if (parentId) {
      if (parentId === id) {
        throw new BadRequestException('Kategori kendisinin alt kategorisi olamaz');
      }

      const parentCategory = await this.prisma.category.findUnique({
        where: { id: parentId },
      });

      if (!parentCategory) {
        throw new NotFoundException('Üst kategori bulunamadı');
      }

      if (!parentCategory.isActive) {
        throw new BadRequestException('Üst kategori aktif değil');
      }

      // Döngüsel referans kontrolü
      const isDescendant = await this.isDescendant(parentId, id);
      if (isDescendant) {
        throw new BadRequestException('Döngüsel kategori ilişkisi oluşturulamaz');
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        ...categoryData,
        ...(parentId !== undefined && { parentId }),
      },
      include: {
        parent: true,
        children: true,
      },
    });
  }

  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        children: true,
        products: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    // Alt kategoriler varsa silinemez
    if (category.children.length > 0) {
      throw new BadRequestException('Alt kategorileri olan kategori silinemez');
    }

    // Ürünler varsa silinemez
    if (category.products.length > 0) {
      throw new BadRequestException('Ürünleri olan kategori silinemez');
    }

    await this.prisma.category.delete({
      where: { id },
    });

    return { message: 'Kategori başarıyla silindi' };
  }

  async toggleStatus(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    return this.prisma.category.update({
      where: { id },
      data: { isActive: !category.isActive },
      include: {
        parent: true,
        children: true,
      },
    });
  }

  async getProductsByCategory(id: string, page: number = 1, limit: number = 20) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where: { 
          categoryId: id,
          isActive: true,
        },
        skip,
        take: limit,
        include: {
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
      this.prisma.product.count({
        where: { 
          categoryId: id,
          isActive: true,
        },
      }),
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

  private async isDescendant(ancestorId: string, descendantId: string): Promise<boolean> {
    const descendants = await this.prisma.category.findMany({
      where: { parentId: ancestorId },
      select: { id: true },
    });

    for (const descendant of descendants) {
      if (descendant.id === descendantId) {
        return true;
      }
      if (await this.isDescendant(descendant.id, descendantId)) {
        return true;
      }
    }

    return false;
  }
}
