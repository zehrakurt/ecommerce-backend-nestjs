import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ContactService {
  constructor(private prisma: PrismaService) {}

  async createContactForm(data: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) {
    return this.prisma.contactForm.create({
      data,
    });
  }

  async getAllContactForms(page = 1, limit = 20, isRead?: boolean) {
    const skip = (page - 1) * limit;
    const where = isRead !== undefined ? { isRead } : {};

    const [forms, total] = await Promise.all([
      this.prisma.contactForm.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.contactForm.count({ where }),
    ]);

    return {
      forms,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getContactFormById(id: string) {
    return this.prisma.contactForm.findUnique({
      where: { id },
    });
  }

  async markAsRead(id: string) {
    return this.prisma.contactForm.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async deleteContactForm(id: string) {
    return this.prisma.contactForm.delete({
      where: { id },
    });
  }

  async getUnreadCount() {
    return this.prisma.contactForm.count({
      where: { isRead: false },
    });
  }
}
