import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BlogService {
  constructor(private prisma: PrismaService) {}

  async createPost(data: {
    title: string;
    slug: string;
    content: string;
    excerpt?: string;
    image?: string;
    language?: string;
  }) {
    // Check if slug already exists
    const existingPost = await this.prisma.blogPost.findUnique({
      where: { slug: data.slug },
    });

    if (existingPost) {
      throw new ConflictException('Slug already exists');
    }

    return this.prisma.blogPost.create({
      data: {
        title: data.title,
        slug: data.slug,
        content: data.content,
        excerpt: data.excerpt,
        image: data.image,
        language: data.language || 'tr',
      },
    });
  }

  async getAllPosts(
    page = 1,
    limit = 20,
    language = 'tr',
    isPublished?: boolean,
  ) {
    const skip = (page - 1) * limit;
    const where: any = { language };
    
    if (isPublished !== undefined) {
      where.isPublished = isPublished;
    }

    const [posts, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          image: true,
          isPublished: true,
          language: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.blogPost.count({ where }),
    ]);

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getPostBySlug(slug: string, includeUnpublished = false) {
    const where: any = { slug };
    
    if (!includeUnpublished) {
      where.isPublished = true;
    }

    const post = await this.prisma.blogPost.findFirst({
      where,
    });

    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    return post;
  }

  async getPostById(id: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { id },
    });

    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    return post;
  }

  async updatePost(id: string, data: {
    title?: string;
    slug?: string;
    content?: string;
    excerpt?: string;
    image?: string;
    isPublished?: boolean;
    language?: string;
  }) {
    // Check if new slug already exists (if slug is being updated)
    if (data.slug) {
      const existingPost = await this.prisma.blogPost.findFirst({
        where: {
          slug: data.slug,
          NOT: { id },
        },
      });

      if (existingPost) {
        throw new ConflictException('Slug already exists');
      }
    }

    return this.prisma.blogPost.update({
      where: { id },
      data,
    });
  }

  async deletePost(id: string) {
    return this.prisma.blogPost.delete({
      where: { id },
    });
  }

  async publishPost(id: string) {
    return this.prisma.blogPost.update({
      where: { id },
      data: { isPublished: true },
    });
  }

  async unpublishPost(id: string) {
    return this.prisma.blogPost.update({
      where: { id },
      data: { isPublished: false },
    });
  }

  async getPublishedPosts(language = 'tr', page = 1, limit = 20) {
    return this.getAllPosts(page, limit, language, true);
  }

  async searchPosts(query: string, language = 'tr', page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    
    const [posts, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        where: {
          language,
          isPublished: true,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { content: { contains: query, mode: 'insensitive' } },
            { excerpt: { contains: query, mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          image: true,
          createdAt: true,
        },
      }),
      this.prisma.blogPost.count({
        where: {
          language,
          isPublished: true,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { content: { contains: query, mode: 'insensitive' } },
            { excerpt: { contains: query, mode: 'insensitive' } },
          ],
        },
      }),
    ]);

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getBlogStats() {
    const [totalPosts, publishedPosts, draftPosts] = await Promise.all([
      this.prisma.blogPost.count(),
      this.prisma.blogPost.count({ where: { isPublished: true } }),
      this.prisma.blogPost.count({ where: { isPublished: false } }),
    ]);

    return {
      totalPosts,
      publishedPosts,
      draftPosts,
    };
  }
}
