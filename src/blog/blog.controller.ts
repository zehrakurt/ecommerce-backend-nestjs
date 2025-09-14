import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { BlogService } from './blog.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Controller('blog')
export class BlogController {
  constructor(private blogService: BlogService) {}

  @Post()
  @UseGuards(AdminGuard)
  async createPost(@Body() body: {
    title: string;
    slug: string;
    content: string;
    excerpt?: string;
    image?: string;
    language?: string;
  }) {
    return this.blogService.createPost(body);
  }

  @Get()
  async getAllPosts(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('language') language = 'tr',
    @Query('published') published?: boolean,
  ) {
    return this.blogService.getAllPosts(+page, +limit, language, published);
  }

  @Get('published')
  async getPublishedPosts(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('language') language = 'tr',
  ) {
    return this.blogService.getPublishedPosts(language, +page, +limit);
  }

  @Get('search')
  async searchPosts(
    @Query('q') query: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('language') language = 'tr',
  ) {
    return this.blogService.searchPosts(query, language, +page, +limit);
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  async getBlogStats() {
    return this.blogService.getBlogStats();
  }

  @Get('slug/:slug')
  async getPostBySlug(
    @Param('slug') slug: string,
    @Query('includeUnpublished') includeUnpublished = false,
  ) {
    return this.blogService.getPostBySlug(slug, includeUnpublished);
  }

  @Get(':id')
  @UseGuards(AdminGuard)
  async getPostById(@Param('id') id: string) {
    return this.blogService.getPostById(id);
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  async updatePost(@Param('id') id: string, @Body() body: {
    title?: string;
    slug?: string;
    content?: string;
    excerpt?: string;
    image?: string;
    isPublished?: boolean;
    language?: string;
  }) {
    return this.blogService.updatePost(id, body);
  }

  @Put(':id/publish')
  @UseGuards(AdminGuard)
  async publishPost(@Param('id') id: string) {
    return this.blogService.publishPost(id);
  }

  @Put(':id/unpublish')
  @UseGuards(AdminGuard)
  async unpublishPost(@Param('id') id: string) {
    return this.blogService.unpublishPost(id);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deletePost(@Param('id') id: string) {
    return this.blogService.deletePost(id);
  }
}
