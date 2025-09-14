import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { AdminGuard } from './guards/admin.guard';
import { UsersManagementService } from './users-management.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { UpdateUserDto } from '../users/dto/update-user.dto';

@Controller('admin/users')
@UseGuards(AdminGuard)
export class UsersManagementController {
  constructor(private readonly usersManagementService: UsersManagementService) {}

  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    
    return this.usersManagementService.findAll({
      page: pageNum,
      limit: limitNum,
      search,
      status: status === 'active' ? true : status === 'inactive' ? false : undefined,
    });
  }

  @Get('stats')
  async getUserStats() {
    return this.usersManagementService.getUserStats();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersManagementService.findOne(id);
  }

  @Post()
  async create(@Body() createUserDto: CreateUserDto) {
    return this.usersManagementService.create(createUserDto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersManagementService.update(id, updateUserDto);
  }

  @Patch(':id/toggle-status')
  async toggleStatus(@Param('id') id: string) {
    return this.usersManagementService.toggleStatus(id);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.usersManagementService.remove(id);
  }

  @Get(':id/orders')
  async getUserOrders(@Param('id') id: string) {
    return this.usersManagementService.getUserOrders(id);
  }

  @Get(':id/addresses')
  async getUserAddresses(@Param('id') id: string) {
    return this.usersManagementService.getUserAddresses(id);
  }
}
