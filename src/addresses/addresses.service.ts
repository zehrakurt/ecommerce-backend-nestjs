import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createAddressDto: CreateAddressDto) {
    const { isDefault, districtId, ...addressData } = createAddressDto;

    // İlçe kontrolü
    const district = await this.prisma.district.findUnique({
      where: { id: districtId },
    });

    if (!district) {
      throw new NotFoundException('İlçe bulunamadı');
    }

    // Eğer varsayılan adres olarak işaretlenmişse, diğer adresleri varsayılan olmaktan çıkar
    if (isDefault) {
      await this.prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const address = await this.prisma.address.create({
      data: {
        ...addressData,
        districtId,
        isDefault: isDefault || false,
        userId,
      },
      include: {
        district: {
          include: {
            city: true,
          },
        },
      },
    });

    return address;
  }

  async findAllByUser(userId: string) {
    return this.prisma.address.findMany({
      where: { userId },
      include: {
        district: {
          include: {
            city: true,
          },
        },
      },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  }

  async findOne(id: string, userId: string) {
    const address = await this.prisma.address.findFirst({
      where: { id, userId },
      include: {
        district: {
          include: {
            city: true,
          },
        },
      },
    });

    if (!address) {
      throw new NotFoundException('Adres bulunamadı');
    }

    return address;
  }

  async update(id: string, userId: string, updateAddressDto: UpdateAddressDto) {
    const { isDefault, districtId, ...addressData } = updateAddressDto;

    // Adres kontrolü
    const existingAddress = await this.prisma.address.findFirst({
      where: { id, userId },
    });

    if (!existingAddress) {
      throw new NotFoundException('Adres bulunamadı');
    }

    // İlçe kontrolü (eğer güncelleniyor ise)
    if (districtId) {
      const district = await this.prisma.district.findUnique({
        where: { id: districtId },
      });

      if (!district) {
        throw new NotFoundException('İlçe bulunamadı');
      }
    }

    // Eğer varsayılan adres olarak işaretlenmişse, diğer adresleri varsayılan olmaktan çıkar
    if (isDefault) {
      await this.prisma.address.updateMany({
        where: { userId, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const updatedAddress = await this.prisma.address.update({
      where: { id },
      data: {
        ...addressData,
        ...(districtId && { districtId }),
        ...(isDefault !== undefined && { isDefault }),
      },
      include: {
        district: {
          include: {
            city: true,
          },
        },
      },
    });

    return updatedAddress;
  }

  async remove(id: string, userId: string) {
    const address = await this.prisma.address.findFirst({
      where: { id, userId },
    });

    if (!address) {
      throw new NotFoundException('Adres bulunamadı');
    }

    // Varsayılan adres siliniyorsa ve başka adresler varsa, en son eklenen adresi varsayılan yap
    if (address.isDefault) {
      const otherAddresses = await this.prisma.address.findMany({
        where: { userId, id: { not: id } },
        orderBy: { createdAt: 'desc' },
        take: 1,
      });

      if (otherAddresses.length > 0) {
        await this.prisma.address.update({
          where: { id: otherAddresses[0].id },
          data: { isDefault: true },
        });
      }
    }

    await this.prisma.address.delete({
      where: { id },
    });

    return { message: 'Adres başarıyla silindi' };
  }

  async setAsDefault(id: string, userId: string) {
    const address = await this.prisma.address.findFirst({
      where: { id, userId },
    });

    if (!address) {
      throw new NotFoundException('Adres bulunamadı');
    }

    if (address.isDefault) {
      throw new BadRequestException('Bu adres zaten varsayılan adres');
    }

    // Diğer adresleri varsayılan olmaktan çıkar
    await this.prisma.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });

    // Bu adresi varsayılan yap
    const updatedAddress = await this.prisma.address.update({
      where: { id },
      data: { isDefault: true },
      include: {
        district: {
          include: {
            city: true,
          },
        },
      },
    });

    return updatedAddress;
  }

  async getDefaultAddress(userId: string) {
    const defaultAddress = await this.prisma.address.findFirst({
      where: { userId, isDefault: true },
      include: {
        district: {
          include: {
            city: true,
          },
        },
      },
    });

    return defaultAddress;
  }
}
