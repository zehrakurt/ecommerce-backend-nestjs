import { Injectable, ConflictException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { LoginAdminDto } from './dto/login-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(createAdminDto: CreateAdminDto) {
    const { email, password, ...adminData } = createAdminDto;

    // Email kontrolü
    const existingAdmin = await this.prisma.admin.findUnique({
      where: { email },
    });

    if (existingAdmin) {
      throw new ConflictException('Bu email adresi zaten kullanılıyor');
    }

    // Şifreyi hashle
    const hashedPassword = await bcrypt.hash(password, 12);

    // Admin oluştur
    const admin = await this.prisma.admin.create({
      data: {
        ...adminData,
        email,
        password: hashedPassword,
        isActive: true,
        createdAt: new Date(),
      },
    });

    // Şifreyi response'dan çıkar
    const { password: _, ...adminWithoutPassword } = admin;

    // JWT token oluştur
    const token = this.jwtService.sign({
      sub: admin.id,
      email: admin.email,
      role: 'admin',
    });

    return {
      admin: adminWithoutPassword,
      access_token: token,
    };
  }

  async login(loginAdminDto: LoginAdminDto) {
    const { email, password } = loginAdminDto;

    // Admin bul
    const admin = await this.prisma.admin.findUnique({
      where: { email },
    });

    if (!admin) {
      throw new UnauthorizedException('Geçersiz email veya şifre');
    }

    if (!admin.isActive) {
      throw new UnauthorizedException('Hesabınız devre dışı bırakılmış');
    }

    // Şifre kontrolü
    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Geçersiz email veya şifre');
    }

    // Son giriş zamanını güncelle
    await this.prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    // Şifreyi response'dan çıkar
    const { password: _, ...adminWithoutPassword } = admin;

    // JWT token oluştur
    const token = this.jwtService.sign({
      sub: admin.id,
      email: admin.email,
      role: 'admin',
    });

    return {
      admin: adminWithoutPassword,
      access_token: token,
    };
  }

  async findAll() {
    const admins = await this.prisma.admin.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    return admins;
  }

  async findOne(id: string) {
    const admin = await this.prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    if (!admin) {
      throw new NotFoundException('Admin bulunamadı');
    }

    return admin;
  }

  async update(id: string, updateAdminDto: UpdateAdminDto) {
    const admin = await this.prisma.admin.findUnique({
      where: { id },
    });

    if (!admin) {
      throw new NotFoundException('Admin bulunamadı');
    }

    // Eğer şifre güncelleniyor ise hashle
    if (updateAdminDto.password) {
      updateAdminDto.password = await bcrypt.hash(updateAdminDto.password, 12);
    }

    const updatedAdmin = await this.prisma.admin.update({
      where: { id },
      data: updateAdminDto,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    return updatedAdmin;
  }

  async remove(id: string) {
    const admin = await this.prisma.admin.findUnique({
      where: { id },
    });

    if (!admin) {
      throw new NotFoundException('Admin bulunamadı');
    }

    await this.prisma.admin.delete({
      where: { id },
    });

    return { message: 'Admin başarıyla silindi' };
  }

  async toggleStatus(id: string) {
    const admin = await this.prisma.admin.findUnique({
      where: { id },
    });

    if (!admin) {
      throw new NotFoundException('Admin bulunamadı');
    }

    const updatedAdmin = await this.prisma.admin.update({
      where: { id },
      data: { isActive: !admin.isActive },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    return updatedAdmin;
  }
}
