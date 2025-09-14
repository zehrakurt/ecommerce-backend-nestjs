import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { TranslationsService } from './translations.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Controller('translations')
export class TranslationsController {
  constructor(private translationsService: TranslationsService) {}

  @Post()
  @UseGuards(AdminGuard)
  async createTranslation(@Body() body: {
    key: string;
    language: string;
    value: string;
  }) {
    return this.translationsService.createTranslation(body);
  }

  @Post('bulk')
  @UseGuards(AdminGuard)
  async bulkCreateTranslations(@Body() body: {
    translations: {
      key: string;
      language: string;
      value: string;
    }[];
  }) {
    return this.translationsService.bulkCreateTranslations(body.translations);
  }

  @Get()
  async getTranslations(
    @Query('language') language: string,
    @Query('keys') keys?: string,
  ) {
    const keyArray = keys ? keys.split(',') : undefined;
    return this.translationsService.getTranslations(language, keyArray);
  }

  @Get('all')
  @UseGuards(AdminGuard)
  async getAllTranslations(
    @Query('page') page = 1,
    @Query('limit') limit = 50,
    @Query('language') language?: string,
  ) {
    return this.translationsService.getAllTranslations(+page, +limit, language);
  }

  @Get('languages')
  async getAvailableLanguages() {
    return this.translationsService.getAvailableLanguages();
  }

  @Get('keys')
  @UseGuards(AdminGuard)
  async getTranslationKeys() {
    return this.translationsService.getTranslationKeys();
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  async getTranslationStats() {
    return this.translationsService.getTranslationStats();
  }

  @Put(':key/:language')
  @UseGuards(AdminGuard)
  async updateTranslation(
    @Param('key') key: string,
    @Param('language') language: string,
    @Body() body: { value: string },
  ) {
    return this.translationsService.updateTranslation(key, language, body.value);
  }

  @Delete(':key/:language')
  @UseGuards(AdminGuard)
  async deleteTranslation(
    @Param('key') key: string,
    @Param('language') language: string,
  ) {
    return this.translationsService.deleteTranslation(key, language);
  }
}
