import { Controller, Post, Get, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ContactService } from './contact.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Controller('contact')
export class ContactController {
  constructor(private contactService: ContactService) {}

  @Post()
  async createContactForm(@Body() body: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) {
    return this.contactService.createContactForm(body);
  }

  @Get()
  @UseGuards(AdminGuard)
  async getAllContactForms(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('isRead') isRead?: boolean,
  ) {
    return this.contactService.getAllContactForms(+page, +limit, isRead);
  }

  @Get('unread-count')
  @UseGuards(AdminGuard)
  async getUnreadCount() {
    return this.contactService.getUnreadCount();
  }

  @Get(':id')
  @UseGuards(AdminGuard)
  async getContactFormById(@Param('id') id: string) {
    return this.contactService.getContactFormById(id);
  }

  @Patch(':id/read')
  @UseGuards(AdminGuard)
  async markAsRead(@Param('id') id: string) {
    return this.contactService.markAsRead(id);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteContactForm(@Param('id') id: string) {
    return this.contactService.deleteContactForm(id);
  }
}
