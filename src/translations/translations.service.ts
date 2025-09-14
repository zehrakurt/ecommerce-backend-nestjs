import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TranslationsService {
  constructor(private prisma: PrismaService) {}

  async createTranslation(data: {
    key: string;
    language: string;
    value: string;
  }) {
    return this.prisma.translation.upsert({
      where: {
        key_language: {
          key: data.key,
          language: data.language,
        },
      },
      update: {
        value: data.value,
      },
      create: {
        key: data.key,
        language: data.language,
        value: data.value,
      },
    });
  }

  async getTranslations(language: string, keys?: string[]) {
    const where: any = { language };
    
    if (keys && keys.length > 0) {
      where.key = { in: keys };
    }

    const translations = await this.prisma.translation.findMany({
      where,
    });

    // Convert to key-value object
    const translationMap: Record<string, string> = {};
    translations.forEach(translation => {
      translationMap[translation.key] = translation.value;
    });

    return translationMap;
  }

  async getAllTranslations(page = 1, limit = 50, language?: string) {
    const skip = (page - 1) * limit;
    const where = language ? { language } : {};

    const [translations, total] = await Promise.all([
      this.prisma.translation.findMany({
        where,
        orderBy: { key: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.translation.count({ where }),
    ]);

    return {
      translations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateTranslation(key: string, language: string, value: string) {
    return this.prisma.translation.update({
      where: {
        key_language: {
          key,
          language,
        },
      },
      data: { value },
    });
  }

  async deleteTranslation(key: string, language: string) {
    return this.prisma.translation.delete({
      where: {
        key_language: {
          key,
          language,
        },
      },
    });
  }

  async getAvailableLanguages() {
    const languages = await this.prisma.translation.findMany({
      select: { language: true },
      distinct: ['language'],
    });

    return languages.map(lang => lang.language);
  }

  async getTranslationKeys() {
    const keys = await this.prisma.translation.findMany({
      select: { key: true },
      distinct: ['key'],
    });

    return keys.map(k => k.key);
  }

  async bulkCreateTranslations(translations: {
    key: string;
    language: string;
    value: string;
  }[]) {
    const promises = translations.map(translation =>
      this.createTranslation(translation)
    );

    return Promise.all(promises);
  }

  async getTranslationStats() {
    const [totalTranslations, languages, keys] = await Promise.all([
      this.prisma.translation.count(),
      this.getAvailableLanguages(),
      this.getTranslationKeys(),
    ]);

    return {
      totalTranslations,
      totalLanguages: languages.length,
      totalKeys: keys.length,
      languages,
    };
  }
}
