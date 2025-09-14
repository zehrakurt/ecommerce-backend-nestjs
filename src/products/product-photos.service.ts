import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePhotoDto } from './dto/create-photo.dto';
import { UpdatePhotoDto } from './dto/update-photo.dto';

@Injectable()
export class ProductPhotosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createPhotoDto: CreatePhotoDto) {
    const { productId, url, isPrimary } = createPhotoDto;


    if (isPrimary) {
      await this.prisma.productPhoto.updateMany({
        where: { productId },
        data: { isPrimary: false },
      });
    }


    const maxOrder = await this.prisma.productPhoto.findFirst({
      where: { productId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    return this.prisma.productPhoto.create({
      data: {
        productId,
        url,
        isPrimary: isPrimary ?? false,
        order: (maxOrder?.order || 0) + 1,
      },
    });
  }

  async update(photoId: number, updatePhotoDto: UpdatePhotoDto) {
    const { isPrimary, order } = updatePhotoDto;

    const photo = await this.prisma.productPhoto.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new BadRequestException('Photo not found');
    }

    if (isPrimary) {
      await this.prisma.productPhoto.updateMany({
        where: { productId: photo.productId },
        data: { isPrimary: false },
      });
    }

    return this.prisma.productPhoto.update({
      where: { id: photoId },
      data: { isPrimary, order },
    });
  }

  async delete(photoId: number) {
    const photo = await this.prisma.productPhoto.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new BadRequestException('Photo not found');
    }

    await this.prisma.productPhoto.delete({
      where: { id: photoId },
    });

   
    const photos = await this.prisma.productPhoto.findMany({
      where: { productId: photo.productId },
      orderBy: { order: 'asc' },
    });

    for (let i = 0; i < photos.length; i++) {
      await this.prisma.productPhoto.update({
        where: { id: photos[i].id },
        data: { order: i + 1 },
      });
    }

    return { message: 'Photo deleted and order updated' };
  }
}
