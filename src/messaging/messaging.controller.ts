import { Controller, Post, Get, Patch, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { MessagingService } from './messaging.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { MessageType } from '@prisma/client';

@Controller('messaging')
export class MessagingController {
  constructor(private messagingService: MessagingService) {}

  @Post('send')
  @UseGuards(JwtAuthGuard)
  async sendMessage(@Request() req, @Body() body: {
    content: string;
    messageType: MessageType;
    orderId?: string;
    receiverId?: string;
  }) {
    return this.messagingService.sendMessage({
      content: body.content,
      messageType: body.messageType,
      orderId: body.orderId,
      senderId: req.user.id,
      receiverId: body.receiverId,
    });
  }

  @Post('admin/send')
  @UseGuards(AdminGuard)
  async sendAdminMessage(@Request() req, @Body() body: {
    content: string;
    messageType: MessageType;
    orderId?: string;
    receiverId?: string;
  }) {
    return this.messagingService.sendMessage({
      content: body.content,
      messageType: body.messageType,
      orderId: body.orderId,
      adminId: req.admin.id,
      receiverId: body.receiverId,
    });
  }

  @Get('conversation/:orderId')
  @UseGuards(JwtAuthGuard)
  async getConversation(@Request() req, @Param('orderId') orderId: string) {
    return this.messagingService.getConversation(orderId, req.user.id);
  }

  @Get('admin/conversation/:orderId')
  @UseGuards(AdminGuard)
  async getAdminConversation(@Request() req, @Param('orderId') orderId: string) {
    return this.messagingService.getConversation(orderId, undefined, req.admin.id);
  }

  @Get('conversations')
  @UseGuards(JwtAuthGuard)
  async getUserConversations(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.messagingService.getUserConversations(req.user.id, +page, +limit);
  }

  @Get('admin/conversations')
  @UseGuards(AdminGuard)
  async getAdminConversations(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.messagingService.getAdminConversations(req.admin.id, +page, +limit);
  }

  @Patch('read/:messageId')
  @UseGuards(JwtAuthGuard)
  async markAsRead(@Request() req, @Param('messageId') messageId: string) {
    return this.messagingService.markAsRead(messageId, req.user.id);
  }

  @Patch('admin/read/:messageId')
  @UseGuards(AdminGuard)
  async markAsReadAdmin(@Request() req, @Param('messageId') messageId: string) {
    return this.messagingService.markAsRead(messageId, undefined, req.admin.id);
  }

  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  async getUnreadCount(@Request() req) {
    return this.messagingService.getUnreadCount(req.user.id);
  }

  @Get('admin/unread-count')
  @UseGuards(AdminGuard)
  async getAdminUnreadCount(@Request() req) {
    return this.messagingService.getUnreadCount(undefined, req.admin.id);
  }
}
